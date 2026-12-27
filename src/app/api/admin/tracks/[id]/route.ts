import { readJson, assertSameOrigin } from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { trackSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;
  const { id } = await context.params;

  try {
    const body = await readJson(req);
    const parsed = trackSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid track update." }, { status: 400 });
    }
    const track = await prisma.hackathonTrack.update({ where: { id }, data: parsed.data });
    await prisma.auditLog.create({
      data: { actorId: auth.session.userId, action: "TRACK_UPDATED", targetType: "TRACK", targetId: id, details: track.title },
    });
    return NextResponse.json({ track });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ error: "Slug already in use." }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to update track." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;
  const { id } = await context.params;

  try {
    const count = await prisma.registration.count({ where: { trackId: id } });
    if (count > 0) {
      return NextResponse.json(
        { error: `Cannot delete a track with ${count} existing registration(s). Toggle it inactive instead.` },
        { status: 409 }
      );
    }
    await prisma.hackathonTrack.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { actorId: auth.session.userId, action: "TRACK_DELETED", targetType: "TRACK", targetId: id },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete track." }, { status: 500 });
  }
}
