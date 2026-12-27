export async function verifyChallenge(token?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const site = process.env.TURNSTILE_SITE_KEY;
  if (!secret && !site && process.env.NODE_ENV !== "production") return true;
  if (!secret || !site || !token || !process.env.APP_ORIGIN) return false;
  try {
    const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
      redirect: "error",
      cache: "no-store",
    });
    if (!result.ok) return false;
    const check = await result.json();
    return check.success === true && check.action === "register" &&
      check.hostname === new URL(process.env.APP_ORIGIN).hostname;
  } catch { return false; }
}
