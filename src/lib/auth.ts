import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";

import { promisify } from "node:util";

const production = process.env.NODE_ENV === "production";
const cookieName = production ? "__Host-vx_session" : "vx_dev";
const cookieOptions = { httpOnly: true, sameSite: "lax" as const, path: "/", secure: production };
const scrypt = promisify(crypto.scrypt);

export interface SessionPayload {
  userId: string;
  email: string;
  role: "PARTICIPANT" | "ADMIN";
  fullName: string;
  exp: number;
}

export async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64) as Buffer;
  return salt + ":" + derived.toString("hex");
}

export async function verifyPassword(password: string, storedHash?: string) {
  const [salt, hex] = (storedHash || "").split(":");
  // Also run scrypt for an unknown account.
  const derived = await scrypt(password, salt || "missing-account", 64) as Buffer;
  const key = Buffer.from(hex || "", "hex");
  return key.length === derived.length && crypto.timingSafeEqual(key, derived);
}

// Store only a keyed digest. Rotating SESSION_SECRET invalidates every session.
function digest(token: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) throw new Error("Configure SESSION_SECRET");
  return crypto.createHmac("sha256", secret).update(token).digest("hex");
}

async function currentDigest() {
  const token = (await cookies()).get(cookieName)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : null;
}

export async function attachSessionCookie(res: NextResponse, user: { id: string; role: string }) {
  const token = crypto.randomBytes(32).toString("hex");
  const maxAge = user.role === "ADMIN" ? 3600 * 4 : 3600 * 24;
  const previous = await currentDigest();
  await prisma.$transaction([
    prisma.session.deleteMany({ where: { OR: [
      { expiresAt: { lte: new Date() } }, ...(previous ? [{ digest: previous }] : [])
    ] } }),
    prisma.session.create({ data: {
      digest: digest(token), userId: user.id, expiresAt: new Date(Date.now() + maxAge * 1000)
    } }),
  ]);
  res.cookies.set(cookieName, token, { ...cookieOptions, maxAge });
}

export async function clearSessionCookie(res: NextResponse) {
  const key = await currentDigest();
  if (key) await prisma.session.deleteMany({ where: { digest: key } });
  res.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
}

export async function getSession(): Promise<SessionPayload | null> {
  const key = await currentDigest();
  if (!key) return null;
  const session = await prisma.session.findUnique({
    where: { digest: key },
    include: { user: { select: { id: true, email: true, fullName: true, role: true } } },
  });
  if (!session || session.expiresAt.getTime() <= Date.now()) return null;
  const { user } = session;
  return {
    userId: user.id, email: user.email, fullName: user.fullName,
    role: user.role === "ADMIN" ? "ADMIN" : "PARTICIPANT",
    exp: Math.floor(session.expiresAt.getTime() / 1000),
  };
}

export async function requireApiAuth(): Promise<
  { session: SessionPayload; error: null } | { session: null; error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      session: null,
      error: NextResponse.json({ error: "Authentication required. Please sign in." }, { status: 401 }),
    };
  }
  return { session, error: null };
}

export async function requireApiAdmin(): Promise<
  { session: SessionPayload; error: null } | { session: null; error: NextResponse }
> {
  const result = await requireApiAuth();
  if (result.error) return result;
  if (result.session.role !== "ADMIN") {
    return {
      session: null,
      error: NextResponse.json({ error: "Forbidden. Administrator access required." }, { status: 403 }),
    };
  }
  return result;
}
