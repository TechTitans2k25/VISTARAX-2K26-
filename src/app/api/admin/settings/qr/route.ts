import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { deletePrivateImage, savePrivateImage } from "@/lib/storage";

const MAX_QR_BYTES = 3 * 1024 * 1024; // 3 MB

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get("qrImage");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a valid official UPI QR image file (PNG, JPG, or WebP)." },
        { status: 400 }
      );
    }

    const current = await prisma.eventSettings.findUnique({
      where: { id: "main" },
      select: { officialQrStorageKey: true },
    });

    const saved = await savePrivateImage("qr", file, MAX_QR_BYTES);

    await prisma.eventSettings.update({
      where: { id: "main" },
      data: {
        officialQrStorageKey: saved.storageKey,
        officialQrMimeType: saved.mimeType,
        officialQrSha256: saved.sha256Hash,
        officialQrUpdatedAt: new Date(),
      },
    });

    if (current?.officialQrStorageKey) {
      await deletePrivateImage("qr", current.officialQrStorageKey);
    }

    await prisma.auditLog.create({
      data: {
        actorId: auth.session.userId,
        action: "OFFICIAL_QR_UPLOADED",
        targetType: "EVENT_SETTINGS",
        targetId: "main",
        details: `Uploaded official UPI QR (${saved.mimeType}, ${saved.fileSize} bytes)`,
      },
    });

    return NextResponse.json({
      hasOfficialQr: true,
      officialQrUpdatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to upload QR code.";
    const isValidation = msg.includes("Invalid image") || msg.includes("exceeds") || msg.includes("empty");
    return NextResponse.json({ error: msg }, { status: isValidation ? 400 : 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const current = await prisma.eventSettings.findUnique({
    where: { id: "main" },
    select: { officialQrStorageKey: true },
  });

  if (current?.officialQrStorageKey) {
    await deletePrivateImage("qr", current.officialQrStorageKey);
  }

  await prisma.eventSettings.update({
    where: { id: "main" },
    data: {
      officialQrStorageKey: null,
      officialQrMimeType: null,
      officialQrSha256: null,
      officialQrUpdatedAt: null,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: auth.session.userId,
      action: "OFFICIAL_QR_REMOVED",
      targetType: "EVENT_SETTINGS",
      targetId: "main",
    },
  });

  return NextResponse.json({ hasOfficialQr: false });
}
