import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { savePrivateImage, deletePrivateImage } from "@/lib/storage";
import { utrRegex } from "@/lib/validation";
import { readUpload, assertSameOrigin, checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security";
import { triggerSingleRegistrationSyncAsync } from "@/lib/google-sheets";

const MAX_PROOF_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`pay:${ip}`, 80, 5 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);

  let savedStorageKey: string | null = null;
  try {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;

    const participantLimit = checkRateLimit(`proof:${auth.session.userId}`, 12, 15 * 60_000);
    if (!participantLimit.allowed) return rateLimitResponse(participantLimit.retryAfterSec);

    const formData = await readUpload(req, MAX_PROOF_BYTES);
    if (!formData) return NextResponse.json({ error: "Invalid or oversized upload." }, { status: 400 });
    const registrationCode = String(formData.get("registrationCode") || "").trim().toUpperCase();
    const utrRaw = String(formData.get("utrNumber") || "").trim().toUpperCase().replace(/\s+/g, "");
    const amountPaidRaw = String(formData.get("amountPaid") || "").trim();
    const proofFile = formData.get("screenshot");

    if (!registrationCode) {
      return NextResponse.json({ error: "Registration ID is required." }, { status: 400 });
    }
    if (!utrRegex.test(utrRaw)) {
      return NextResponse.json(
        { error: "Enter the 12-digit UPI reference (UTR)." },
        { status: 400 }
      );
    }
    if (!/^[1-9]\d{0,7}(?:\.0{1,2})?$/.test(amountPaidRaw)) {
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
    if (registration.participant.userId !== auth.session.userId) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (registration.status === "CANCELLED" || !["PENDING_PAYMENT", "PAYMENT_REJECTED"].includes(registration.payment.status)) {
      return NextResponse.json(
        { error: "Submission closed. Check your dashboard before paying again." },
        { status: 409 }
      );
    }

    // Verify submitted amount matches expected fee
    const amount = Number(amountPaidRaw);
    if (amount !== registration.payment.amountExpected) {
      return NextResponse.json(
        {
          error: `Confirmed amount (${amount}) must match the exact registration fee (${registration.payment.amountExpected} ${registration.payment.currency}).`,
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

    // Serialize duplicate detection and the state transition in one SQLite write transaction.
    const payment = registration.payment;
    const updated = await prisma.$transaction(async (tx) => {
      const duplicate = await tx.paymentProof.findFirst({
        where: { sha256Hash: saved.sha256Hash, paymentId: { not: payment.id } },
        select: { id: true },
      });
      if (duplicate) return null;
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id, updatedAt: payment.updatedAt, status: payment.status },
        data: {
          utrNumber: utrRaw, amountPaid: amount, status: "PAYMENT_SUBMITTED",
          rejectionReason: null, submittedAt: new Date(), verifiedAt: null, verifiedById: null,
        },
        select: { status: true, submittedAt: true },
      });
      await tx.paymentProof.create({
        data: {
          paymentId: payment.id,
          storageKey: saved.storageKey,
          originalFilename: saved.originalFilename,
          mimeType: saved.mimeType,
          fileSize: saved.fileSize,
          sha256Hash: saved.sha256Hash,
          uploadedById: auth.session.userId,
        },
      });

      return updatedPayment;
    });
    if (!updated) {
      await deletePrivateImage("proofs", saved.storageKey);
      return NextResponse.json({ error: "Receipt already used for another registration." }, { status: 409 });
    }
    savedStorageKey = null;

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
    if (err instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2025", "P2034"].includes(err.code)) {
      return NextResponse.json(
        { error: "Duplicate UTR or payment state changed. Refresh your dashboard." },
        { status: 409 }
      );
    }
    const msg = err instanceof Error ? err.message : "Failed to submit payment proof.";
    const isValidation =
      msg.includes("Invalid image") || msg.includes("exceeds maximum") || msg.includes("empty");
    if (!isValidation) console.error("Payment submit error.");
    return NextResponse.json({ error: isValidation ? msg : "Payment proof could not be saved." }, { status: isValidation ? 400 : 500 });
  }
}
