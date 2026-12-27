import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  const participant =
    session.role === "PARTICIPANT"
      ? await prisma.participant.findUnique({
          where: { userId: session.userId },
          select: {
            registration: {
              select: { registrationCode: true, status: true },
            },
          },
        })
      : null;

  return NextResponse.json({
    user: {
      id: session.userId,
      email: session.email,
      fullName: session.fullName,
      role: session.role,
      registrationCode: participant?.registration?.registrationCode ?? null,
    },
  });
}
