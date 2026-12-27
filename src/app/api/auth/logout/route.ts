import { assertSameOrigin } from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const res = NextResponse.json({ ok: true });
  await clearSessionCookie(res);
  return res;
}
