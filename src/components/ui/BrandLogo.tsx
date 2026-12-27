"use client";

import Link from "next/link";

export function BrandLogo({
  eventName = "VISTARAX 2K26",
  compact = false,
}: {
  eventName?: string;
  compact?: boolean;
}) {
  const words = eventName.trim().split(/\s+/);
  const main = words[0] || "VISTARAX";
  const suffix = words.slice(1).join(" ");

  return (
    <Link href="/" className="group inline-flex items-center gap-2.5 focus:outline-none">
      <div
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3"
        style={{
          background:
            "linear-gradient(135deg, color-mix(in srgb, var(--accent-1) 28%, transparent), color-mix(in srgb, var(--accent-2) 28%, transparent))",
        }}
      >
        <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M18 3L31 10.5V25.5L18 33L5 25.5V10.5L18 3Z"
            stroke="url(#vx_grad)"
            strokeWidth="2.2"
          />
          <path
            d="M11 12L18 25L25 12"
            stroke="var(--accent-1)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="12" r="2" fill="var(--accent-3)" />
          <defs>
            <linearGradient id="vx_grad" x1="5" y1="3" x2="31" y2="33" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F43F8E" />
              <stop offset="0.55" stopColor="#A855F7" />
              <stop offset="1" stopColor="#00F0FF" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-base font-bold tracking-[0.12em] text-[var(--text-primary)]">
            {main}
            {suffix ? <span className="ml-1 text-[var(--accent-1)]">{suffix}</span> : null}
          </span>
          <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
            DSU • IT • TECH TITANS
          </span>
        </div>
      )}
    </Link>
  );
}
