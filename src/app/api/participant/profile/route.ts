import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile details." },
        { status: 400 }
      );
    }

    const existing = await prisma.participant.findUnique({
      where: { userId: auth.session.userId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Participant profile not found." }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: auth.session.userId },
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

    return NextResponse.json({ participant: updated });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json({ error: "Unable to update profile." }, { status: 500 });
  }
}
