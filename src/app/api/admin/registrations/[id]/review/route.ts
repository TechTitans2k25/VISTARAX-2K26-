import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { paymentReviewSchema } from "@/lib/validation";
import { readJson, assertSameOrigin } from "@/lib/security";
import { triggerSingleRegistrationSyncAsync } from "@/lib/google-sheets";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    const body = await readJson(req);
    const parsed = paymentReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review payload." },
        { status: 400 }
      );
    }

    const registration = await prisma.registration.findUnique({
      where: { id },
      include: { payment: { include: { _count: { select: { proofs: true } } } } },
    });

    if (!registration || !registration.payment) {
      return NextResponse.json({ error: "Registration record not found." }, { status: 404 });
    }

    const { action, rejectionReason, adminNotes, paymentVersion, bankUtr, bankAmount } = parsed.data;
    const payment = registration.payment;
    if (payment.updatedAt.toISOString() !== paymentVersion ||
        !["PAYMENT_SUBMITTED", "VERIFICATION_IN_PROGRESS"].includes(payment.status) ||
        registration.status === "CANCELLED" || !payment.submittedAt || !payment._count.proofs) {
      return NextResponse.json({ error: "No current submission to review. Reload registrations." }, { status: 409 });
    }
    if (action === "APPROVE" && (!payment.utrNumber || bankUtr !== payment.utrNumber ||
        bankAmount !== payment.amountExpected || bankAmount !== payment.amountPaid ||
        bankAmount !== registration.totalFee || payment.currency !== registration.currency)) {
      return NextResponse.json({ error: "The credited UTR and amount must match the submitted payment and fee." }, { status: 400 });
    }

    if (action === "REJECT" && rejectionReason.trim().length < 3) {
      return NextResponse.json(
        { error: "Please provide a clear rejection reason so the participant can resubmit." },
        { status: 400 }
      );
    }

    const nextPayStatus = { MARK_IN_PROGRESS: "VERIFICATION_IN_PROGRESS", APPROVE: "PAYMENT_APPROVED", REJECT: "PAYMENT_REJECTED" }[action];
    const nextRegStatus = action === "APPROVE" ? "CONFIRMED" : "REGISTERED";
    const verifiedAt = action === "MARK_IN_PROGRESS" ? null : new Date();
    const verifiedById = verifiedAt ? auth.session.userId : null;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id, updatedAt: payment.updatedAt, status: payment.status },
        data: {
          status: nextPayStatus,
          rejectionReason: action === "REJECT" ? rejectionReason : null,
          adminNotes: adminNotes || payment.adminNotes,
          verifiedAt,
          verifiedById,
        },
      });

      const reg = await tx.registration.update({
        where: { id: registration.id, status: registration.status },
        data: { status: nextRegStatus },
        include: {
          participant: true,
          track: { select: { id: true, title: true, accentColor: true } },
          team: { include: { members: true } },
          payment: {
            include: {
              proofs: {
                orderBy: { uploadedAt: "desc" },
                select: {
                  id: true,
                  originalFilename: true,
                  mimeType: true,
                  fileSize: true,
                  uploadedAt: true,
                },
              },
              verifiedBy: { select: { fullName: true, email: true } },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.session.userId,
          action: `PAYMENT_${action}`,
          targetType: "REGISTRATION",
          targetId: registration.registrationCode,
          details:
            action === "REJECT"
              ? `Rejected payment: ${rejectionReason}`
              : `Payment set to ${nextPayStatus}; registration set to ${nextRegStatus}`,
        },
      });

      return reg;
    });

    triggerSingleRegistrationSyncAsync(updated.registrationCode);

    return NextResponse.json({ registration: updated });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && ["P2025", "P2034"].includes(err.code)) {
      return NextResponse.json({ error: "Another review changed this payment. Please refresh." }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to save payment review." }, { status: 500 });
  }
}
