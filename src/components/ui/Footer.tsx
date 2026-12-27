import Link from "next/link";
import { Mail, Phone, MapPin, Github, Linkedin, Twitter, Instagram, MessageSquare } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import type { PublicEventData } from "@/lib/public-data";

export function Footer({ settings }: { settings: PublicEventData["settings"] }) {
  const eventName = settings?.eventName || "VISTARAX 2K26";
  const year = new Date().getFullYear();

  const socials = [
    { href: settings?.socialGithub || "https://github.com", label: "GitHub", Icon: Github },
    { href: settings?.socialLinkedin || "https://linkedin.com", label: "LinkedIn", Icon: Linkedin },
    { href: settings?.socialTwitter || "https://x.com", label: "X / Twitter", Icon: Twitter },
    { href: settings?.socialInstagram || "https://instagram.com", label: "Instagram", Icon: Instagram },
    { href: settings?.socialDiscord || "https://discord.com", label: "Discord", Icon: MessageSquare },
  ];

  return (
    <footer className="no-print relative overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-void)] pb-24 md:pb-0">
      {/* Animated glowing top beam */}
      <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[720px] -translate-x-1/2 rounded-full bg-violet-600/15 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo eventName={eventName} />
            <p className="text-sm leading-relaxed text-slate-400">
              {settings?.organizationName || "AetherHack Collective & Innovation Labs"}
            </p>
            <div className="flex items-center gap-2 pt-1">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-all hover:-translate-y-0.5 hover:border-cyan-400/50 hover:text-cyan-300"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
              Explore Arena
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              {[
                ["/#about", "About Hackathon"],
                ["/#tracks", "Innovation Tracks"],
                ["/#timeline", "Event Timeline"],
                ["/#prizes", "Prizes & Rewards"],
                ["/#sponsors", "Sponsors & Partners"],
                ["/#faq", "FAQ"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href!} className="transition-colors hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-violet-300">
              Contact & Venue
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <a href={`mailto:${settings?.supportEmail || "hello@aetherhack.dev"}`} className="hover:text-white">
                  {settings?.supportEmail || "hello@aetherhack.dev"}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                <span>{settings?.supportPhone || "+91 90000 00000 [Placeholder]"}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-400" />
                <span>{settings?.venueAddress || "Venue address editable in Admin Settings"}</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-fuchsia-300">
              Portals & Policies
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/register" className="text-cyan-300 hover:underline">
                  Participant Registration
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-white">
                  Participant Dashboard
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white">
                  Organizer Admin Portal
                </Link>
              </li>
              <li className="pt-2">
                <Link href="/legal/privacy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/legal/terms" className="hover:text-white">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/legal/refund" className="hover:text-white">
                  Refund & Cancellation Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            © {year} {eventName}. Built for bold innovators. All sample/placeholder details can be edited in Admin Settings.
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
            Status: <span className={settings?.isRegistrationOpen ? "text-emerald-400" : "text-amber-400"}>
              {settings?.isRegistrationOpen ? "Registrations Open" : "Registrations Closed"}
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
