import { verifiedQr, instructions } from "@/lib/payee";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { code } = await context.params;
  const registration = await prisma.registration.findUnique({
    where: { registrationCode: code.toUpperCase() },
    include: {
      participant: {
        select: {
          id: true,
          userId: true,
          fullName: true,
          email: true,
          mobile: true,
          college: true,
          department: true,
          yearOfStudy: true,
          city: true,
          country: true,
        },
      },
      track: { select: { id: true, title: true, accentColor: true, iconName: true } },
      team: {
        include: {
          members: {
            orderBy: [{ isLeader: "desc" }, { createdAt: "asc" }],
          },
        },
      },
      payment: {
        select: {
          upiIdSnapshot: true, amountExpected: true, amountPaid: true, currency: true, utrNumber: true,
          status: true, rejectionReason: true, verifiedAt: true, submittedAt: true,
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
      },
    },
  });

  if (!registration) {
    return NextResponse.json({ error: "Registration not found." }, { status: 404 });
  }

  // Ownership check: strictly owner or ADMIN
  const isOwner = registration.participant.userId === auth.session.userId;
  if (!isOwner && auth.session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const settings = await prisma.eventSettings.findUnique({
    where: { id: "main" },
    select: {
      eventName: true,
      editionLabel: true,
      venueName: true,
      venueCity: true,
      venueAddress: true,
      eventStartIso: true,
      eventEndIso: true,
      durationLabel: true,
      formatLabel: true,
      currency: true,
      upiId: true,
      upiAccountName: true,
      officialQrStorageKey: true,
      officialQrSha256: true,
      officialQrUpdatedAt: true,
      paymentInstructions: true,
      supportEmail: true,
      supportPhone: true,
    },
  });

  const ready = !!settings && settings.upiId === registration.payment?.upiIdSnapshot &&
    Boolean(await verifiedQr(settings));
  return NextResponse.json({
    registration,
    paymentConfig: settings
      ? {
          eventName: settings.eventName,
          editionLabel: settings.editionLabel,
          venueName: settings.venueName,
          venueCity: settings.venueCity,
          venueAddress: settings.venueAddress,
          eventStartIso: settings.eventStartIso,
          eventEndIso: settings.eventEndIso,
          durationLabel: settings.durationLabel,
          formatLabel: settings.formatLabel,
          currency: settings.currency,
          upiId: ready ? settings.upiId : null,
          upiAccountName: ready ? settings.upiAccountName : null,
          hasOfficialQr: ready,
          qrIntegrityVerified: ready,
          officialQrUpdatedAt: settings.officialQrUpdatedAt?.toISOString() ?? null,
          paymentInstructions: ready ? instructions : "Payments paused. Contact the organizers before sending money.",
          supportEmail: settings.supportEmail,
          supportPhone: settings.supportPhone,
        }
      : null,
  });
}
