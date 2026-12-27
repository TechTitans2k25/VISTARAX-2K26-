"use client";

import Link from "next/link";
import { Home, Layers, CalendarClock, Palette, Rocket } from "lucide-react";
import { useTheme } from "../ThemeProvider";

export function MobileDock() {
  const { cycleTheme, meta } = useTheme();

  return (
    <nav
      aria-label="Mobile quick actions"
      className="no-print fixed inset-x-3 bottom-3 z-50 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="glass-panel-strong flex items-center justify-between gap-1 rounded-2xl px-2 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
        <Link
          href="/#home"
          className="flex min-h-[46px] flex-1 flex-col items-center justify-center rounded-xl text-[var(--text-secondary)] active:bg-white/10"
        >
          <Home className="h-4 w-4" />
          <span className="mt-0.5 text-[10px] font-medium">Home</span>
        </Link>
        <Link
          href="/#tracks"
          className="flex min-h-[46px] flex-1 flex-col items-center justify-center rounded-xl text-[var(--text-secondary)] active:bg-white/10"
        >
          <Layers className="h-4 w-4" />
          <span className="mt-0.5 text-[10px] font-medium">Tracks</span>
        </Link>
        <Link
          href="/register"
          className="flex min-h-[48px] flex-[1.35] flex-col items-center justify-center rounded-xl px-2 font-display text-[10px] font-bold uppercase tracking-wider text-slate-950 shadow-lg"
          style={{ background: "linear-gradient(120deg, var(--accent-1), var(--accent-2))" }}
        >
          <Rocket className="h-4 w-4" />
          <span className="mt-0.5">Register</span>
        </Link>
        <Link
          href="/#timeline"
          className="flex min-h-[46px] flex-1 flex-col items-center justify-center rounded-xl text-[var(--text-secondary)] active:bg-white/10"
        >
          <CalendarClock className="h-4 w-4" />
          <span className="mt-0.5 text-[10px] font-medium">Agenda</span>
        </Link>
        <button
          type="button"
          onClick={cycleTheme}
          aria-label={`Switch theme (current: ${meta.name})`}
          className="flex min-h-[46px] flex-1 flex-col items-center justify-center rounded-xl text-[var(--text-secondary)] active:bg-white/10"
        >
          <Palette className="h-4 w-4 text-[var(--accent-1)]" />
          <span className="mt-0.5 text-[10px] font-medium">Theme</span>
        </button>
      </div>
    </nav>
  );
}
