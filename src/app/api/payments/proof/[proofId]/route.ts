import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { readPrivateImage } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ proofId: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { proofId } = await context.params;
  const proof = await prisma.paymentProof.findUnique({
    where: { id: proofId },
    include: {
      payment: {
        include: {
          registration: {
            include: {
              participant: { select: { userId: true } },
            },
          },
        },
      },
    },
  });

  if (!proof) {
    return NextResponse.json({ error: "Payment proof not found." }, { status: 404 });
  }

  // Strictly restrict screenshot access to ADMIN or the owning participant
  const isOwner = proof.payment.registration.participant.userId === auth.session.userId;
  if (!isOwner && auth.session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const buffer = await readPrivateImage("proofs", proof.storageKey);
  if (!buffer || createHash("sha256").update(buffer).digest("hex") !== proof.sha256Hash) {
    return NextResponse.json({ error: "Stored proof image could not be found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": proof.mimeType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store, max-age=0",
      "Content-Disposition": "inline",
    },
  });
}
