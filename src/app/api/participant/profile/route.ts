import { triggerSingleRegistrationSyncAsync } from "@/lib/google-sheets";
import { readJson, assertSameOrigin, checkRateLimit, rateLimitResponse } from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  try {
    const limit = checkRateLimit(`profile:${auth.session.userId}`, 10, 15 * 60_000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const body = await readJson(req);
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile details." },
        { status: 400 }
      );
    }

    const existing = await prisma.participant.findUnique({
      where: { userId: auth.session.userId },
      include: { registration: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Participant profile not found." }, { status: 404 });
    }

    if (existing.registration && existing.registration.status !== "REGISTERED") {
      return NextResponse.json({ error: "Contact the organizers to correct a confirmed or closed registration." }, { status: 409 });
    }
    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: auth.session.userId },
        data: { fullName: parsed.data.fullName },
      });
      await tx.teamMember.updateMany({
        where: { team: { leaderId: existing.id }, isLeader: true },
        data: { fullName: parsed.data.fullName },
      });
      return tx.participant.update({
        where: { id: existing.id },
        data: {
          fullName: parsed.data.fullName,
          mobile: parsed.data.mobile,
          college: parsed.data.college,
          department: parsed.data.department,
          yearOfStudy: parsed.data.yearOfStudy,
          city: parsed.data.city,
          country: parsed.data.country,
        },
      });
    });

    if (existing.registration) triggerSingleRegistrationSyncAsync(existing.registration.registrationCode);
    return NextResponse.json({ participant: updated });
  } catch (err) {
    console.error("Profile update error.");
    return NextResponse.json({ error: "Unable to update profile." }, { status: 500 });
  }
}
