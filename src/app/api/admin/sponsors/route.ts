import { readJson, assertSameOrigin } from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { sponsorSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;
  const sponsors = await prisma.sponsor.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json({ sponsors });
}

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await readJson(req, 450000);
    const parsed = sponsorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid sponsor data." }, { status: 400 });
    }
    const sponsor = await prisma.sponsor.create({
      data: {
        ...parsed.data,
        websiteUrl: parsed.data.websiteUrl || null,
        logoDataUrl: parsed.data.logoDataUrl || null,
        description: parsed.data.description || null,
      },
    });
    await prisma.auditLog.create({
      data: { actorId: auth.session.userId, action: "SPONSOR_CREATED", targetType: "SPONSOR", targetId: sponsor.id, details: sponsor.name },
    });
    return NextResponse.json({ sponsor }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create sponsor." }, { status: 500 });
  }
}
