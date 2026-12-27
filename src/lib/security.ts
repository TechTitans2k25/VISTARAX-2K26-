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
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip") || "local";
}

/**
 * Lightweight in-memory sliding-window rate limiter.
 * Zero latency impact; protects login, registration, and payment proof routes from abuse.
 */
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

/**
 * CSRF defense: ensure state-changing requests originate from the same host
 * when an Origin header is supplied by browsers.
 */
export function assertSameOrigin(req: NextRequest): NextResponse | null {
  const origin = req.headers.get("origin");
  if (!origin) return null; // Non-browser API clients (curl/tests)

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const hostHeader = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").toLowerCase();
    if (hostHeader && originHost !== hostHeader) {
      return NextResponse.json(
        { error: "Cross-origin request blocked for security." },
        { status: 403 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  return null;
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
