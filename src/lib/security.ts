import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __vistaraxRateBuckets?: Map<string, Bucket>;
};

const buckets = globalForRateLimit.__vistaraxRateBuckets ?? new Map<string, Bucket>();
if (!globalForRateLimit.__vistaraxRateBuckets) {
  globalForRateLimit.__vistaraxRateBuckets = buckets;
}

export function getClientIp(req: NextRequest): string {
  // Only trust a reverse proxy that overwrites this header and isolates the origin.
  const ip = req.headers.get("x-real-ip") || "";
  return process.env.TRUST_PROXY === "true" && isIP(ip) ? ip : "shared";
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  // Opportunistic cleanup so memory stays bounded
  if (buckets.size > 4000) {
    for (const [k, v] of buckets.entries()) {
      if (v.resetAt <= now) buckets.delete(k);
    }
  }

  const existing = buckets.get(key);
  if (!existing && buckets.size >= 5000) return { allowed: false, retryAfterSec: 60 };
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function rateLimitResponse(retryAfterSec: number): NextResponse {
  return NextResponse.json(
    { error: `Too many requests. Please wait ${retryAfterSec} seconds and try again.` },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    }
  );
}

export function assertSameOrigin(req: NextRequest): NextResponse | null {
  const origin = req.headers.get("origin");
  const expected = process.env.APP_ORIGIN ||
    (process.env.NODE_ENV !== "production" ? "http://" + req.headers.get("host") : "");
  if (!origin || origin !== expected || req.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  }
  return null;
}

// Bound the stream itself, including chunked requests without Content-Length.
async function boundedBody(req: NextRequest, limit: number) {
  if (!req.body || Number(req.headers.get("content-length")) > limit) return null;
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function readJson(req: NextRequest, limit = 32768): Promise<unknown> {
  if (req.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") return null;
  try {
    const body = await boundedBody(req, limit);
    return body ? JSON.parse(body.toString("utf8")) : null;
  } catch { return null; }
}

export async function readUpload(req: NextRequest, limit: number) {
  const type = req.headers.get("content-type") || "";
  if (!type.startsWith("multipart/form-data;")) return null;
  try {
    const bytes = await boundedBody(req, limit + 16384);
    if (!bytes) return null;
    return await new Response(new Uint8Array(bytes), { headers: { "Content-Type": type } }).formData();
  } catch { return null; }
}

/**
 * Sanitize UPI deep-link components so injected characters cannot alter pa/am fields.
 */
export function buildSafeUpiDeepLink(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
}): string {
  const safePa = params.upiId.trim();
  if (!/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,40}$/.test(safePa)) {
    return "";
  }
  const safePn = encodeURIComponent(params.payeeName.slice(0, 50));
  const safeAm = Math.max(1, Math.round(params.amount)).toFixed(2);
  const safeTn = encodeURIComponent(params.note.replace(/[^a-zA-Z0-9 -]/g, "").slice(0, 40));
  return `upi://pay?pa=${encodeURIComponent(safePa)}&pn=${safePn}&am=${safeAm}&cu=INR&tn=${safeTn}`;
}
