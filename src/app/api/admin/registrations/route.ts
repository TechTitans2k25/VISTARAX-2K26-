import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = req.nextUrl;
  const q = (searchParams.get("q") || "").trim();
  const trackId = (searchParams.get("trackId") || "").trim();
  const college = (searchParams.get("college") || "").trim();
  const participationType = (searchParams.get("type") || "").trim();
  const paymentStatus = (searchParams.get("paymentStatus") || "").trim();

  const where: Prisma.RegistrationWhereInput = {};
  if (trackId && trackId !== "ALL") where.trackId = trackId;
  if (participationType === "INDIVIDUAL" || participationType === "TEAM") {
    where.participationType = participationType;
  }
  if (paymentStatus && paymentStatus !== "ALL") {
    where.payment = { is: { status: paymentStatus } };
  }
  if (college && college !== "ALL") {
    where.participant = { is: { college: { contains: college } } };
  }
  if (q) {
    where.OR = [
      { registrationCode: { contains: q } },
      { teamNameSnapshot: { contains: q } },
      { participant: { is: { fullName: { contains: q } } } },
      { participant: { is: { email: { contains: q } } } },
      { participant: { is: { college: { contains: q } } } },
      { payment: { is: { utrNumber: { contains: q } } } },
    ];
  }

  const [registrations, allColleges] = await Promise.all([
    prisma.registration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        participant: true,
        track: { select: { id: true, title: true, accentColor: true } },
        team: {
          include: {
            members: { orderBy: [{ isLeader: "desc" }, { createdAt: "asc" }] },
          },
        },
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
    }),
    prisma.participant.findMany({
      select: { college: true },
      distinct: ["college"],
      orderBy: { college: "asc" },
    }),
  ]);

  return NextResponse.json({
    registrations,
    colleges: allColleges.map((c) => c.college),
  });
}
