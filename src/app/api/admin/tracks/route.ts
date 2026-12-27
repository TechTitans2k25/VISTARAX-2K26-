import { readJson, assertSameOrigin } from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { trackSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const tracks = await prisma.hackathonTrack.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { _count: { select: { registrations: true } } },
  });
  return NextResponse.json({ tracks });
}

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await readJson(req);
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid track data." }, { status: 400 });
    }
    const track = await prisma.hackathonTrack.create({ data: parsed.data });
    await prisma.auditLog.create({
      data: { actorId: auth.session.userId, action: "TRACK_CREATED", targetType: "TRACK", targetId: track.id, details: track.title },
    });
    return NextResponse.json({ track }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ error: "A track with that slug already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to create track." }, { status: 500 });
  }
}
