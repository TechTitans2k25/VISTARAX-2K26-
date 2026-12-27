import { readJson, assertSameOrigin } from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { sponsorSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;
  const { id } = await context.params;

  try {
    const body = await readJson(req, 450000);
    const parsed = sponsorSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid sponsor update." }, { status: 400 });
    }
    const sponsor = await prisma.sponsor.update({
      where: { id },
      data: {
        ...parsed.data,
        websiteUrl: parsed.data.websiteUrl === "" ? null : parsed.data.websiteUrl,
      },
    });
    return NextResponse.json({ sponsor });
  } catch {
    return NextResponse.json({ error: "Failed to update sponsor." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;
  const { id } = await context.params;

  try {
    await prisma.sponsor.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete sponsor." }, { status: 500 });
  }
}
