import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const participant = await prisma.participant.findUnique({
    where: { userId: auth.session.userId },
    include: {
      registration: {
        include: {
          track: true,
          team: {
            include: {
              members: { orderBy: [{ isLeader: "desc" }, { createdAt: "asc" }] },
            },
          },
          payment: {
            select: {
              amountExpected: true, amountPaid: true, currency: true, utrNumber: true,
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
      },
    },
  });

  const payStatus = participant?.registration?.payment?.status ?? "PENDING_PAYMENT";
  const allowedAudiences = ["ALL"];
  if (payStatus === "PAYMENT_APPROVED") allowedAudiences.push("APPROVED_ONLY");
  if (payStatus === "PENDING_PAYMENT" || payStatus === "PAYMENT_REJECTED") {
    allowedAudiences.push("PENDING_PAYMENT");
  }

  const [announcements, timeline, settings] = await Promise.all([
    prisma.announcement.findMany({
      where: { audience: { in: allowedAudiences } },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        title: true,
        message: true,
        priority: true,
        audience: true,
        createdAt: true,
      },
    }),
    prisma.timelineItem.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.eventSettings.findUnique({
      where: { id: "main" },
      select: {
        eventName: true,
        editionLabel: true,
        eventStartIso: true,
        eventEndIso: true,
        registrationDeadlineIso: true,
        venueName: true,
        venueCity: true,
        venueAddress: true,
        durationLabel: true,
        formatLabel: true,
        currency: true,
        supportEmail: true,
        supportPhone: true,
      },
    }),
  ]);

  return NextResponse.json({
    user: {
      id: auth.session.userId,
      email: auth.session.email,
      fullName: auth.session.fullName,
      role: auth.session.role,
    },
    participant,
    announcements,
    timeline,
    event: settings,
  });
}
