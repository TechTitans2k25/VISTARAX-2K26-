
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifiedQr } from "@/lib/payee";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const settings = await prisma.eventSettings.findUnique({
      where: { id: "main" },
      select: {
        upiId: true, upiAccountName: true,
        officialQrStorageKey: true,
        officialQrMimeType: true,
        officialQrSha256: true,
        eventName: true,
      },
    });

    if (!settings?.officialQrStorageKey) {
      return NextResponse.json(
        { error: "Official organizer UPI QR code has not been configured yet." },
        { status: 404 }
      );
    }

    const buffer = await verifiedQr(settings);
    if (!buffer) return NextResponse.json({ error: "QR unavailable. Contact organizers." }, { status: 503 });

    const isDownload = req.nextUrl.searchParams.get("download") === "1";
    const ext =
      settings.officialQrMimeType === "image/jpeg"
        ? "jpg"
        : settings.officialQrMimeType === "image/webp"
        ? "webp"
        : "png";
    const safeSlug = settings.eventName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

    const headers = new Headers();
    headers.set("Content-Type", settings.officialQrMimeType || "image/png");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Cache-Control", "no-store, max-age=0");
    if (settings.officialQrSha256) {
      headers.set("X-QR-Verified", "sha256");
    }
    if (isDownload) {
      headers.set("Content-Disposition", `attachment; filename="${safeSlug || "vistarax"}-official-upi-qr.${ext}"`);
    }

    return new NextResponse(new Uint8Array(buffer), { status: 200, headers });
  } catch (err) {
    console.error("Official QR GET error.");
    return NextResponse.json({ error: "Failed to retrieve QR image." }, { status: 500 });
  }
}
