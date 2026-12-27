import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { readJson, assertSameOrigin, checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/security";

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  try {
    const body = await readJson(req);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials payload." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const ip = getClientIp(req);
    const bulk = checkRateLimit(`login-ip:${ip}`, 80, 60_000);
    if (!bulk.allowed) return rateLimitResponse(bulk.retryAfterSec);
    const account = checkRateLimit(`account:${email}`, 20, 900_000);
    if (!account.allowed) return rateLimitResponse(account.retryAfterSec);
    const limit = checkRateLimit(`login:${ip}:${email}`, 8, 15 * 60 * 1000);
    if (!limit.allowed) {
      return rateLimitResponse(limit.retryAfterSec);
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        passwordHash: true,
        participant: {
          select: {
            registration: {
              select: { registrationCode: true },
            },
          },
        },
      },
    });

    if (!await verifyPassword(parsed.data.password, user?.passwordHash) || !user) {
      if (user?.role === "ADMIN") {
        await prisma.auditLog.create({
          data: {
            actorId: user.id,
            action: "FAILED_ADMIN_LOGIN",
            targetType: "AUTH",
            targetId: email,
            details: `Failed login attempt from ${ip}`,
          },
        }).catch(() => {});
      }
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        registrationCode: user.participant?.registration?.registrationCode ?? null,
      },
    });
    await attachSessionCookie(res, user);
    return res;
  } catch (err) {
    console.error("Login error.");
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
