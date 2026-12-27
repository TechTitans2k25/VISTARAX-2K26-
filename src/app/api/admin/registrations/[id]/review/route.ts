import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { paymentReviewSchema } from "@/lib/validation";
import { assertSameOrigin } from "@/lib/security";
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
    const body = await req.json();
    const parsed = paymentReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review payload." },
        { status: 400 }
      );
    }

    const registration = await prisma.registration.findUnique({
      where: { id },
      include: { payment: true },
    });

    if (!registration || !registration.payment) {
      return NextResponse.json({ error: "Registration record not found." }, { status: 404 });
    }

    const { action, rejectionReason, adminNotes, registrationStatus } = parsed.data;

    if (action === "REJECT" && rejectionReason.trim().length < 3) {
      return NextResponse.json(
        { error: "Please provide a clear rejection reason so the participant can resubmit." },
        { status: 400 }
      );
    }

    let nextPayStatus = registration.payment.status;
    let nextRegStatus = registrationStatus || registration.status;
    let verifiedAt: Date | null = registration.payment.verifiedAt;
    let verifiedById: string | null = registration.payment.verifiedById;

    if (action === "MARK_IN_PROGRESS") {
      nextPayStatus = "VERIFICATION_IN_PROGRESS";
      if (!registrationStatus && registration.status === "CONFIRMED") {
        nextRegStatus = "REGISTERED";
      }
    } else if (action === "APPROVE") {
      nextPayStatus = "PAYMENT_APPROVED";
      nextRegStatus = registrationStatus || "CONFIRMED";
      verifiedAt = new Date();
      verifiedById = auth.session.userId;
    } else if (action === "REJECT") {
      nextPayStatus = "PAYMENT_REJECTED";
      nextRegStatus = registrationStatus || "REGISTERED";
      verifiedAt = new Date();
      verifiedById = auth.session.userId;
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: registration.payment!.id },
        data: {
          status: nextPayStatus,
          rejectionReason: action === "REJECT" ? rejectionReason : null,
          adminNotes: adminNotes || registration.payment!.adminNotes,
          verifiedAt,
          verifiedById,
        },
      });

      const reg = await tx.registration.update({
        where: { id: registration.id },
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
    console.error("Admin review error:", err);
    return NextResponse.json({ error: "Unable to save payment review." }, { status: 500 });
  }
}
