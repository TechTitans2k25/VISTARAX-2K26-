import { readJson, assertSameOrigin } from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { prizeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;
  const prizes = await prisma.prize.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ prizes });
}

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await readJson(req);
    const parsed = prizeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid prize." }, { status: 400 });
    }
    const prize = await prisma.prize.create({ data: parsed.data });
    await prisma.auditLog.create({
      data: { actorId: auth.session.userId, action: "PRIZE_CREATED", targetType: "PRIZE", targetId: prize.id, details: prize.title },
    });
    return NextResponse.json({ prize }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create prize." }, { status: 500 });
  }
}
