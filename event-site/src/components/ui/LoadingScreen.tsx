"use client";

import { useEffect, useState } from "react";

/**
 * Lightweight GPU-accelerated CSS 3D animated loading screen.
 * Runs once per browser session (~1.1s), zero WebGL overhead, click-to-skip,
 * respects prefers-reduced-motion so page load speed is never compromised.
 */
export function LoadingScreen() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (sessionStorage.getItem("vx26_loaded") === "1") return;
      sessionStorage.setItem("vx26_loaded", "1");
    } catch {
      return;
    }

    setVisible(true);
    const fadeTimer = setTimeout(() => setFading(true), 880);
    const hideTimer = setTimeout(() => setVisible(false), 1280);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Loading VISTARAX 2K26"
      onClick={() => {
        setFading(true);
        setTimeout(() => setVisible(false), 260);
      }}
      className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-[var(--bg-void)] transition-opacity duration-400 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Subtle cosmic radial glow */}
      <div
        className="pointer-events-none absolute h-80 w-80 rounded-full blur-[110px]"
        style={{ background: "radial-gradient(circle, var(--accent-1) 0%, var(--accent-2) 55%, transparent 75%)", opacity: 0.25 }}
      />

      {/* CSS 3D Gyroscopic Core */}
      <div className="loader-stage relative flex h-36 w-36 items-center justify-center">
        <div className="loader-ring-1 absolute h-36 w-36 rounded-full border-2 border-transparent" />
        <div className="loader-ring-2 absolute h-28 w-28 rounded-full border-2 border-transparent" />
        <div className="loader-ring-3 absolute h-20 w-20 rounded-full border border-transparent" />
        <div className="loader-cube relative h-10 w-10">
          <div className="loader-face loader-front" />
          <div className="loader-face loader-back" />
          <div className="loader-face loader-left" />
          <div className="loader-face loader-right" />
          <div className="loader-face loader-top" />
          <div className="loader-face loader-bottom" />
        </div>
      </div>

      <div className="mt-7 text-center">
        <div className="font-display text-2xl font-bold tracking-[0.26em] text-[var(--text-primary)]">
          VISTARAX <span className="text-[var(--accent-1)]">2K26</span>
        </div>
        <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.32em] text-[var(--text-muted)]">
          DSU • Dept of IT • TECH TITANS
        </div>
        <div className="mx-auto mt-4 h-[2px] w-44 overflow-hidden rounded-full bg-white/10">
          <div className="loader-progress h-full w-full rounded-full" />
        </div>
        <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
          Tap anywhere to skip
        </p>
      </div>
    </div>
  );
}
