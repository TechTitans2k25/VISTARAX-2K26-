import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, createSessionToken, hashPassword } from "@/lib/auth";
import { computeRegistrationFee, registrationSchema } from "@/lib/validation";
import { generateRegistrationCode } from "@/lib/code-gen";
import { assertSameOrigin, checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security";
import { triggerSingleRegistrationSyncAsync } from "@/lib/google-sheets";

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);

  try {
    const body = await req.json();
    const parsed = registrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Please check your registration details.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const emailLower = data.email.toLowerCase();

    const settings = await prisma.eventSettings.findUnique({ where: { id: "main" } });
    if (!settings) {
      return NextResponse.json({ error: "Event settings not initialized." }, { status: 503 });
    }
    if (!settings.isRegistrationOpen) {
      return NextResponse.json(
        { error: "Registrations are currently closed by the organizers." },
        { status: 403 }
      );
    }

    const track = await prisma.hackathonTrack.findFirst({
      where: { id: data.trackId, isActive: true },
    });
    if (!track) {
      return NextResponse.json(
        { error: "Selected hackathon track is unavailable or inactive." },
        { status: 400 }
      );
    }

    if (data.participationType === "TEAM") {
      if (data.teamSize < settings.minTeamSize || data.teamSize > settings.maxTeamSize) {
        return NextResponse.json(
          { error: `Team size must be between ${settings.minTeamSize} and ${settings.maxTeamSize} members.` },
          { status: 400 }
        );
      }
    }

    // Duplicate email / registration check
    const existingUser = await prisma.user.findUnique({ where: { email: emailLower } });
    if (existingUser) {
      return NextResponse.json(
        { error: "An account or registration already exists for this email address. Please sign in to check your status." },
        { status: 409 }
      );
    }

    const effectiveTeamSize = data.participationType === "TEAM" ? data.teamSize : 1;
    // Always compute fee server-side from EventSettings — never trust client totals!
    const computedFee = computeRegistrationFee(settings, data.participationType, effectiveTeamSize);

    // Retry code generation up to 5 times in the astronomically rare event of collision
    let registrationCode = generateRegistrationCode("VX26");
    for (let i = 0; i < 5; i++) {
      const exists = await prisma.registration.findUnique({
        where: { registrationCode },
        select: { id: true },
      });
      if (!exists) break;
      registrationCode = generateRegistrationCode("VX26");
    }

    const passwordHash = hashPassword(data.password);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: emailLower,
          fullName: data.fullName,
          passwordHash,
          role: "PARTICIPANT",
        },
      });

      const participant = await tx.participant.create({
        data: {
          userId: user.id,
          fullName: data.fullName,
          email: emailLower,
          mobile: data.mobile,
          college: data.college,
          department: data.department,
          yearOfStudy: data.yearOfStudy,
          city: data.city,
          country: data.country,
        },
      });

      const registration = await tx.registration.create({
        data: {
          registrationCode,
          participantId: participant.id,
          participationType: data.participationType,
          trackId: track.id,
          status: "REGISTERED",
          teamNameSnapshot: data.participationType === "TEAM" ? data.teamName : null,
          teamSize: effectiveTeamSize,
          totalFee: computedFee,
          currency: settings.currency,
          agreedTerms: true,
        },
      });

      if (data.participationType === "TEAM") {
        await tx.team.create({
          data: {
            name: data.teamName,
            size: effectiveTeamSize,
            leaderId: participant.id,
            registrationId: registration.id,
            members: {
              create: [
                {
                  fullName: data.fullName,
                  email: emailLower,
                  isLeader: true,
                  roleLabel: "Team Leader",
                },
                ...data.members.map((m) => ({
                  fullName: m.fullName,
                  email: m.email.toLowerCase(),
                  isLeader: false,
                  roleLabel: m.roleLabel || "Member",
                })),
              ],
            },
          },
        });
      }

      const payment = await tx.payment.create({
        data: {
          registrationId: registration.id,
          amountExpected: computedFee,
          currency: settings.currency,
          upiIdSnapshot: settings.upiId,
          status: "PENDING_PAYMENT",
        },
      });

      return { user, participant, registration, payment };
    });

    // Non-blocking background sync to Google Sheets
    triggerSingleRegistrationSyncAsync(created.registration.registrationCode);

    const token = createSessionToken(created.user);
    const res = NextResponse.json(
      {
        registrationCode: created.registration.registrationCode,
        totalFee: created.registration.totalFee,
        currency: created.registration.currency,
        paymentStatus: created.payment.status,
      },
      { status: 201 }
    );
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "Duplicate registration detected. This email or team record already exists." },
        { status: 409 }
      );
    }
    console.error("Registration POST error:", err);
    return NextResponse.json(
      { error: "Unable to complete registration. Please try again." },
      { status: 500 }
    );
  }
}
