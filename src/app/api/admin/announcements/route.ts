import { readJson, assertSameOrigin } from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { announcementSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;
  const announcements = await prisma.announcement.findMany({
    orderBy: { createdAt: "desc" },
    include: { createdBy: { select: { fullName: true } } },
  });
  return NextResponse.json({ announcements });
}

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await readJson(req);
    const parsed = announcementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid announcement." }, { status: 400 });
    }
    const announcement = await prisma.announcement.create({
      data: {
        ...parsed.data,
        createdById: auth.session.userId,
      },
      include: { createdBy: { select: { fullName: true } } },
    });
    await prisma.auditLog.create({
      data: { actorId: auth.session.userId, action: "ANNOUNCEMENT_POSTED", targetType: "ANNOUNCEMENT", targetId: announcement.id, details: announcement.title },
    });
    return NextResponse.json({ announcement }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to publish announcement." }, { status: 500 });
  }
}
