"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, LayoutDashboard, Shield, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BrandLogo } from "./BrandLogo";
import { MagneticButton } from "./MagneticButton";
import { ThemeSwitcher } from "../ThemeProvider";

const NAV_LINKS = [
  { href: "/#home", label: "Home" },
  { href: "/#about", label: "About" },
  { href: "/#timeline", label: "Agenda" },
  { href: "/#tracks", label: "Tracks" },
  { href: "/#prizes", label: "Prizes" },
  { href: "/#sponsors", label: "Partners" },
  { href: "/#faq", label: "FAQ" },
];

export function Navbar({
  eventName = "VISTARAX 2K26",
  isRegistrationOpen = true,
}: {
  eventName?: string;
  isRegistrationOpen?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<{ role: string; fullName: string } | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => setUser(d.user || null))
      .catch(() => setUser(null));
  }, []);

  return (
    <header className="no-print fixed inset-x-0 top-0 z-50 px-3 pt-2.5 sm:px-6 sm:pt-4">
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between rounded-2xl px-3.5 py-2 transition-all duration-300 sm:px-5 sm:py-2.5 ${
          scrolled ? "glass-panel-strong" : "glass-panel"
        }`}
      >
        <BrandLogo eventName={eventName} />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/5 hover:text-[var(--accent-1)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <ThemeSwitcher />

          {user ? (
            <Link
              href={user.role === "ADMIN" ? "/admin" : "/dashboard"}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] transition-colors hover:border-[var(--accent-1)]"
            >
              {user.role === "ADMIN" ? <Shield className="h-3.5 w-3.5" /> : <LayoutDashboard className="h-3.5 w-3.5" />}
              {user.role === "ADMIN" ? "Admin" : "Dashboard"}
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              Sign In
            </Link>
          )}

          <MagneticButton>
            <Link
              href="/register"
              className="animate-shimmer group inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-lg transition-transform hover:scale-[1.03]"
              style={{
                background: "linear-gradient(110deg, var(--accent-1), var(--accent-2))",
              }}
            >
              {isRegistrationOpen ? "Register Now" : "Closed"}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </MagneticButton>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeSwitcher />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] text-[var(--text-primary)]"
            aria-label="Toggle navigation menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="glass-panel-strong mx-auto mt-2 max-w-7xl overflow-hidden rounded-2xl p-4 lg:hidden"
          >
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] active:bg-white/10"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                Switch Theme
              </p>
              <ThemeSwitcher compact />
            </div>

            <div className="mt-3 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
              <Link
                href={user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : "/login"}
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)]"
              >
                {user ? (user.role === "ADMIN" ? "Admin Console" : "Participant Dashboard") : "Sign In"}
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-white"
                style={{
                  background: "linear-gradient(110deg, var(--accent-1), var(--accent-2))",
                }}
              >
                {isRegistrationOpen ? "Register Now" : "View Status"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
