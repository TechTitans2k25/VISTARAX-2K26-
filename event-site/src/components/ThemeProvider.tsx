"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Palette, Check } from "lucide-react";

export type ThemeId = "cyber" | "dsu" | "emerald" | "light";

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  swatch: string;
  primary: string;
  secondary: string;
  tertiary: string;
}

export const THEMES: ThemeMeta[] = [
  { id: "cyber", name: "Cyber Void", swatch: "linear-gradient(135deg,#00f0ff,#8b5cf6)", primary: "#00F0FF", secondary: "#8B5CF6", tertiary: "#EC4899" },
  { id: "dsu", name: "Titanium", swatch: "linear-gradient(135deg,#ff642c,#303338)", primary: "#FF6B38", secondary: "#D04415", tertiary: "#FBBF24" },
  { id: "emerald", name: "Matrix Bio", swatch: "linear-gradient(135deg,#10b981,#06b6d4)", primary: "#10B981", secondary: "#06B6D4", tertiary: "#A3E635" },
  { id: "light", name: "Daylight", swatch: "linear-gradient(135deg,#f8fafc,#4f46e5)", primary: "#4F46E5", secondary: "#DB2777", tertiary: "#0EA5E9" },
];

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (next: ThemeId) => void;
  cycleTheme: () => void;
  meta: ThemeMeta;
}

const defaultTheme = THEMES.find(t => t.id === "light")!;

function applyTheme(next: ThemeId) {
  const root = document.documentElement;
  root.dataset.theme = next;
  root.classList.toggle("dark", next !== "light");
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    "content", getComputedStyle(root).getPropertyValue("--bg-void").trim()
  );
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: defaultTheme.id,
  setTheme: () => {},
  cycleTheme: () => {},
  meta: defaultTheme,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(defaultTheme.id);

  useEffect(() => {
    const initial = document.documentElement.dataset.theme;
    const valid = THEMES.find(t => t.id === initial)?.id ?? defaultTheme.id;
    setThemeState(valid);
    applyTheme(valid);
  }, []);

  function setTheme(next: ThemeId) {
    setThemeState(next);
    applyTheme(next);
    try {
      localStorage.setItem("vx_theme", next);
    } catch {
      // ignore storage quota errors
    }
  }

  function cycleTheme() {
    const idx = THEMES.findIndex((t) => t.id === theme);
    const next = THEMES[(idx + 1) % THEMES.length]!;
    setTheme(next.id);
  }

  const meta = THEMES.find((t) => t.id === theme) ?? defaultTheme;

  return (
    <ThemeContext.Provider value={{ theme, setTheme, cycleTheme, meta }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);

  if (compact) {
    return (
      <div className="grid grid-cols-2 gap-2">
        {THEMES.map((t) => {
          const active = t.id === theme;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTheme(t.id)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                active
                  ? "border-[var(--accent-1)] bg-white/10 text-[var(--text-primary)]"
                  : "border-white/10 bg-white/[0.03] text-[var(--text-secondary)]"
              }`}
            >
              <span
                className="h-4 w-4 shrink-0 rounded-full border border-white/30"
                style={{ background: t.swatch }}
              />
              <span className="truncate">{t.name}</span>
              {active && <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-[var(--accent-1)]" />}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Change website theme"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-all hover:border-[var(--accent-1)]"
      >
        <Palette className="h-3.5 w-3.5 text-[var(--accent-1)]" />
        <span className="hidden xl:inline">Theme</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="glass-panel-strong absolute right-0 top-11 z-50 w-44 rounded-2xl p-2 shadow-2xl">
            <div className="px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
              Select Theme
            </div>
            {THEMES.map((t) => {
              const active = t.id === theme;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-white/10 text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-white/30"
                    style={{ background: t.swatch }}
                  />
                  <span>{t.name}</span>
                  {active && <Check className="ml-auto h-3.5 w-3.5 text-[var(--accent-1)]" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
