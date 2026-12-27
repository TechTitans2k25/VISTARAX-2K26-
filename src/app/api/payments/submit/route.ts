import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { savePrivateImage, deletePrivateImage } from "@/lib/storage";
import { utrRegex } from "@/lib/validation";
import { assertSameOrigin, checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security";
import { triggerSingleRegistrationSyncAsync } from "@/lib/google-sheets";

const MAX_PROOF_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`pay:${ip}`, 12, 15 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);

  let savedStorageKey: string | null = null;
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;

    const formData = await req.formData();
    const registrationCode = String(formData.get("registrationCode") || "").trim().toUpperCase();
    const utrRaw = String(formData.get("utrNumber") || "").trim().toUpperCase().replace(/\s+/g, "");
    const amountPaidRaw = Number(formData.get("amountPaid"));
    const proofFile = formData.get("screenshot");

    if (!registrationCode) {
      return NextResponse.json({ error: "Registration ID is required." }, { status: 400 });
    }
    if (!utrRegex.test(utrRaw)) {
      return NextResponse.json(
        { error: "Enter a valid UPI Transaction ID / UTR number (10–24 alphanumeric characters)." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(amountPaidRaw) || amountPaidRaw <= 0) {
      return NextResponse.json({ error: "Please confirm a valid payment amount." }, { status: 400 });
    }
    if (!(proofFile instanceof File)) {
      return NextResponse.json(
        { error: "Please upload your payment screenshot or receipt image (PNG, JPG, or WebP)." },
        { status: 400 }
      );
    }

    const registration = await prisma.registration.findUnique({
      where: { registrationCode },
      include: {
        participant: { select: { userId: true } },
        payment: true,
      },
    });

    if (!registration || !registration.payment) {
      return NextResponse.json({ error: "Registration or payment record not found." }, { status: 404 });
    }

    // Strict ownership check
    if (registration.participant.userId !== auth.session.userId && auth.session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (registration.payment.status === "PAYMENT_APPROVED") {
      return NextResponse.json(
        { error: "This payment has already been approved by an organizer." },
        { status: 409 }
      );
    }

    // Verify submitted amount matches expected fee
    const roundedAmount = Math.round(amountPaidRaw);
    if (roundedAmount !== registration.payment.amountExpected) {
      return NextResponse.json(
        {
          error: `Confirmed amount (${roundedAmount}) must match the exact registration fee (${registration.payment.amountExpected} ${registration.payment.currency}).`,
        },
        { status: 400 }
      );
    }

    // Prevent reusing someone else's UTR number
    const existingUtr = await prisma.payment.findFirst({
      where: {
        utrNumber: utrRaw,
        id: { not: registration.payment.id },
      },
      select: { id: true },
    });
    if (existingUtr) {
      return NextResponse.json(
        { error: "This UTR / Transaction ID has already been submitted for another registration." },
        { status: 409 }
      );
    }

    // Save validated image strictly to private storage outside public/
    const saved = await savePrivateImage("proofs", proofFile, MAX_PROOF_BYTES);
    savedStorageKey = saved.storageKey;

    // Anti-fraud check: prevent reusing the exact same payment screenshot on another registration
    const dupProof = await prisma.paymentProof.findFirst({
      where: {
        sha256Hash: saved.sha256Hash,
        paymentId: { not: registration.payment.id },
      },
      select: { id: true },
    });
    if (dupProof) {
      await deletePrivateImage("proofs", saved.storageKey);
      savedStorageKey = null;
      return NextResponse.json(
        { error: "This exact payment screenshot has already been uploaded for another registration. Please upload your own unique payment receipt." },
        { status: 409 }
      );
    }

    const settings = await prisma.eventSettings.findUnique({
      where: { id: "main" },
      select: { upiId: true },
    });

    // IMPORTANT: Never auto-approve payment! Always move to PAYMENT_SUBMITTED for manual verification.
    const updated = await prisma.$transaction(async (tx) => {
      await tx.paymentProof.create({
        data: {
          paymentId: registration.payment!.id,
          storageKey: saved.storageKey,
          originalFilename: saved.originalFilename,
          mimeType: saved.mimeType,
          fileSize: saved.fileSize,
          sha256Hash: saved.sha256Hash,
          uploadedById: auth.session.userId,
        },
      });

      return tx.payment.update({
        where: { id: registration.payment!.id },
        data: {
          utrNumber: utrRaw,
          amountPaid: roundedAmount,
          upiIdSnapshot: settings?.upiId ?? registration.payment!.upiIdSnapshot,
          status: "PAYMENT_SUBMITTED",
          rejectionReason: null,
          submittedAt: new Date(),
        },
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
        },
      });
    });

    // Async sync updated payment status + UTR to Google Sheets
    triggerSingleRegistrationSyncAsync(registration.registrationCode);

    return NextResponse.json({
      message: "Your registration has been successfully submitted! Your payment is awaiting verification.",
      payment: updated,
    });
  } catch (err) {
    if (savedStorageKey) {
      await deletePrivateImage("proofs", savedStorageKey);
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "This UTR / Transaction ID is already registered in our system." },
        { status: 409 }
      );
    }
    const msg = err instanceof Error ? err.message : "Failed to submit payment proof.";
    const isValidation =
      msg.includes("Invalid image") || msg.includes("exceeds maximum") || msg.includes("empty");
    console.error("Payment submit error:", err);
    return NextResponse.json({ error: msg }, { status: isValidation ? 400 : 500 });
  }
}
