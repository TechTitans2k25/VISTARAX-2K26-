"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { motion, useScroll, useSpring, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  MapPin,
  Clock,
  Layers,
  ChevronDown,
  Sparkles,
  Target,
  Compass,
  Users,
  CheckCircle2,
  Trophy,
  Award,
  ExternalLink,
  AlertCircle,
  Zap,
  User,
  Lightbulb,
  Cpu,
  Gauge,
  TrendingUp,
  Presentation,
  ShieldCheck,
} from "lucide-react";
import type { PublicEventData } from "@/lib/public-data";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { DynamicIcon } from "./DynamicIcon";
import { Navbar } from "./ui/Navbar";
import { Footer } from "./ui/Footer";
import { MobileDock } from "./ui/MobileDock";
import { ParticleField } from "./ui/ParticleField";
import { CountdownTimer } from "./ui/CountdownTimer";
import { TiltCard } from "./ui/TiltCard";
import { MagneticButton } from "./ui/MagneticButton";
import { AnimatedCounter } from "./ui/AnimatedCounter";

const HeroScene = dynamic(() => import("./3d/HeroScene").then((m) => m.HeroScene), {
  ssr: false,
  loading: () => (
    <div className="flex h-[300px] w-full items-center justify-center sm:h-[420px] lg:h-[540px]">
      <div className="loader-stage relative flex h-44 w-44 items-center justify-center">
        <div className="loader-ring-1 absolute h-44 w-44 rounded-full border-2 border-transparent" />
        <div className="loader-ring-2 absolute h-32 w-32 rounded-full border-2 border-transparent" />
      </div>
    </div>
  ),
});

const TrophyScene = dynamic(() => import("./3d/TrophyScene").then((m) => m.TrophyScene), {
  ssr: false,
  loading: () => (
    <div className="flex h-[280px] items-center justify-center rounded-2xl border border-[var(--border-subtle)]">
      <div className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">
        Loading 3D Trophy Stage...
      </div>
    </div>
  ),
});

const SPONSOR_TIERS: Array<{ key: string; label: string; accent: string; cols: string }> = [
  { key: "PLATINUM", label: "Host University & Department", accent: "text-pink-300 border-pink-400/35", cols: "sm:grid-cols-2" },
  { key: "GOLD", label: "Organizing Collective", accent: "text-amber-300 border-amber-400/35", cols: "sm:grid-cols-2" },
  { key: "SILVER", label: "Silver Sponsors", accent: "text-slate-300 border-slate-400/35", cols: "grid-cols-1 sm:grid-cols-3" },
  { key: "COMMUNITY", label: "Community Partners", accent: "text-violet-300 border-violet-400/35", cols: "grid-cols-1 sm:grid-cols-2" },
  { key: "KNOWLEDGE", label: "Knowledge Partners", accent: "text-cyan-300 border-cyan-400/35", cols: "grid-cols-1 sm:grid-cols-2" },
];

const CRITERIA_ICONS = [Lightbulb, Cpu, CheckCircle2, Gauge, TrendingUp, Presentation];
const CRITERIA_DESCS = [
  "Originality and creative framing of a real-world problem.",
  "Clean architecture, depth of code, and effective technology stack.",
  "Working live prototype delivering core features reliably.",
  "Practical viability, scalability, and cost/deployment readiness.",
  "Measurable value delivered to users, campus, or industry.",
  "Clarity of storytelling, live demo execution, and Q&A defense.",
];

export function LandingPage({ data }: { data: PublicEventData }) {
  const { settings, tracks, timeline, prizes, sponsors, faqs, liveStats } = data;
  const eventName = settings?.eventName || "VISTARAX 2K26";
  const tagline = settings?.tagline || "CODE. CREATE. CONQUER.";
  const [activeTrophy, setActiveTrophy] = useState<"FIRST" | "SECOND" | "THIRD">("FIRST");
  const [agendaFilter, setAgendaFilter] = useState<string>("ALL");
  const [faqCategory, setFaqCategory] = useState<string>("All");
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id ?? null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });

  const faqCategories = ["All", ...Array.from(new Set(faqs.map((f) => f.category)))];
  const visibleFaqs = faqCategory === "All" ? faqs : faqs.filter((f) => f.category === faqCategory);

  const agendaPhases = useMemo(
    () => ["ALL", ...Array.from(new Set(timeline.map((t) => t.phase)))],
    [timeline]
  );
  const visibleAgenda = useMemo(
    () => (agendaFilter === "ALL" ? timeline : timeline.filter((t) => t.phase === agendaFilter)),
    [timeline, agendaFilter]
  );

  const criteriaList = useMemo(
    () =>
      (settings?.evaluationCriteria || "Innovation, Technical Implementation, Functionality, Feasibility, Impact, Presentation")
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
    [settings?.evaluationCriteria]
  );

  const topPrizes = prizes.filter((p) => p.tier === "FIRST" || p.tier === "SECOND" || p.tier === "THIRD");
  const specialPrizes = prizes.filter((p) => p.tier === "SPECIAL" || p.tier === "PERK");
  const headlineParts = tagline.split(/(?<=\.)\s+/).filter(Boolean);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[var(--bg-void)] text-[var(--text-primary)]">
      {/* Scroll progress beam */}
      <motion.div
        style={{
          scaleX,
          background: "linear-gradient(90deg, var(--accent-1), var(--accent-2), var(--accent-3))",
        }}
        className="fixed inset-x-0 top-0 z-[60] h-[2.5px] origin-left"
      />

      <Navbar eventName={eventName} isRegistrationOpen={settings?.isRegistrationOpen ?? true} />

      {/* Subtle configurable-info banner */}
      {settings?.isPlaceholderNoticeOn && (
        <div className="relative z-40 mx-auto max-w-7xl px-3 pt-18 sm:px-6 sm:pt-22">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2 text-[11px] text-amber-200 sm:text-xs">
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>
                <strong>Organizer Note:</strong> Update hall name, exact event dates, registration fee, and prize amounts inside{" "}
                <Link href="/admin" className="underline hover:text-white">
                  Admin Dashboard → Event & QR Settings
                </Link>
                .
              </span>
            </span>
          </div>
        </div>
      )}

      {/* ==================== 1. FULL-SCREEN HERO ==================== */}
      <section
        id="home"
        className={`relative flex min-h-[calc(100svh-1rem)] items-center overflow-hidden ${
          settings?.isPlaceholderNoticeOn ? "pt-6" : "pt-22"
        } pb-14 sm:pb-16`}
      >
        <div className="cyber-grid pointer-events-none absolute inset-0 opacity-65" />
        <div
          className="animate-aurora pointer-events-none absolute -left-32 top-10 h-[480px] w-[480px] rounded-full blur-[130px] opacity-25"
          style={{ background: "var(--accent-1)" }}
        />
        <div
          className="animate-aurora-delayed pointer-events-none absolute -right-28 top-28 h-[500px] w-[500px] rounded-full blur-[140px] opacity-25"
          style={{ background: "var(--accent-2)" }}
        />
        <ParticleField className="opacity-55" />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-center lg:col-span-7 lg:text-left"
          >
            {/* University & Organizer Pill */}
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-1)] backdrop-blur-md sm:text-[11px]">
              <span
                className="h-2 w-2 animate-pulse rounded-full"
                style={{ background: "var(--accent-1)", boxShadow: "0 0 10px var(--accent-1)" }}
              />
              {settings?.editionLabel || "DSU • DEPT OF IT • TECH TITANS"}
            </div>

            <p className="mt-4 font-display text-xs font-bold uppercase tracking-[0.22em] text-[var(--accent-2)] sm:text-sm">
              {settings?.universityName || "Dhanalakshmi Srinivasan University"} — {settings?.departmentName || "Dept. of IT"}
            </p>

            <h1 className="mt-2 font-display text-4xl font-bold leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
              <span className="block text-[var(--text-primary)]">{eventName}</span>
              <span className="mt-1 block text-gradient-cyber text-3xl sm:text-5xl lg:text-6xl">
                {headlineParts.join(" ")}
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base lg:mx-0 lg:text-lg">
              {settings?.heroSubtitle ||
                "A 24-hour flagship hackathon organized by TECH TITANS, Dept. of Information Technology, DSU."}
            </p>

            {/* Quick Event Meta Pills — crisp wrapping on mobile */}
            <div className="mt-5 flex flex-wrap justify-center gap-2 text-[11px] sm:text-xs lg:justify-start">
              <span className="glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-2">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--accent-1)]" />
                {formatShortDate(settings?.eventStartIso)} – {formatShortDate(settings?.eventEndIso)}
              </span>
              <span className="glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-2">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--accent-2)]" />
                {settings?.durationLabel || "24 Hours Non-Stop"}
              </span>
              <span className="glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-3)]" />
                {settings?.venueCity || "Samayapuram, Trichy"}
              </span>
              <span className="glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-2">
                <Layers className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                {settings?.formatLabel || "On-Campus Team Hackathon"}
              </span>
            </div>

            {/* CTAs — full width on tiny phones, side-by-side on sm+ */}
            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
              <MagneticButton className="w-full sm:w-auto">
                <Link
                  href="/register"
                  className="animate-shimmer group inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl px-7 py-3.5 font-display text-sm font-bold uppercase tracking-[0.14em] text-white shadow-xl transition-transform hover:scale-[1.03] sm:w-auto"
                  style={{
                    background: "linear-gradient(115deg, var(--accent-1), var(--accent-2), var(--accent-1))",
                  }}
                >
                  <span>{settings?.isRegistrationOpen === false ? "Registration Closed" : "Register Now"}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </MagneticButton>

              <Link
                href="#timeline"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-6 py-3.5 font-display text-sm font-semibold uppercase tracking-[0.12em] text-[var(--text-primary)] backdrop-blur-md transition-all hover:border-[var(--accent-1)]"
              >
                View 24h Agenda
                <ChevronDown className="h-4 w-4 text-[var(--accent-1)]" />
              </Link>
            </div>

            {/* Countdown */}
            <div className="mt-7 flex flex-col items-center lg:items-start">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--text-muted)]">
                Countdown • 11:00 AM Kickoff • {settings?.organizerGroupName || "TECH TITANS"}
              </p>
              <CountdownTimer targetIso={settings?.eventStartIso || "2027-01-22T11:00:00+05:30"} />
            </div>
          </motion.div>

          {/* 3D Interactive Core + Floating Glass Badges */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.1 }}
            className="relative lg:col-span-5"
          >
            <div
              className="pointer-events-none absolute inset-6 rounded-full blur-3xl opacity-25"
              style={{ background: "linear-gradient(135deg, var(--accent-1), var(--accent-2))" }}
            />
            <HeroScene />

            {/* Floating 3D-feel badges */}
            <div className="animate-bob glass-panel pointer-events-none absolute left-2 top-4 hidden rounded-2xl px-3.5 py-2 sm:block">
              <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--accent-1)]">Sprint</div>
              <div className="font-display text-sm font-bold text-[var(--text-primary)]">24 Hours Live</div>
            </div>
            <div className="animate-bob-slow glass-panel pointer-events-none absolute bottom-12 right-2 hidden rounded-2xl px-3.5 py-2 sm:block">
              <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--accent-3)]">Security</div>
              <div className="flex items-center gap-1 font-display text-xs font-bold text-[var(--text-primary)]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Verified UPI QR
              </div>
            </div>

            <div className="pointer-events-none -mt-3 flex justify-center sm:-mt-5">
              <div className="glass-panel inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                <Zap className="h-3 w-3 text-[var(--accent-1)]" />
                Interactive 3D Core • Theme Reactive
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== STATS STRIP ==================== */}
      <section className="relative border-y border-[var(--border-subtle)] bg-[var(--bg-section-alt)] py-8 backdrop-blur-xl sm:py-10">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { label: "Total Duration", value: settings?.statsBuildersTarget || "24 HRS", accent: "text-[var(--accent-1)]" },
            { label: "Build Phases", value: settings?.statsMentorsCount || "4 Phases", accent: "text-[var(--accent-2)]" },
            { label: "Judging Criteria", value: settings?.statsCollegesCount || "6 Criteria", accent: "text-[var(--accent-3)]" },
            { label: "Registered Live", value: String(liveStats.registrationCount), accent: "text-emerald-400" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className={`font-display text-2xl font-bold sm:text-4xl ${stat.accent}`}>
                <AnimatedCounter value={stat.value} />
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)] sm:text-[11px]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== 2. ABOUT & EVALUATION CRITERIA ==================== */}
      <section id="about" className="relative py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-1)]">
              // 01 • About {eventName}
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
              Innovate. Collaborate. <span className="text-gradient-cyan">Excel.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Organized by <strong>{settings?.organizerGroupName || "TECH TITANS"}</strong>,{" "}
              {settings?.departmentName || "Department of Information Technology"},{" "}
              {settings?.universityName || "Dhanalakshmi Srinivasan University"}.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { icon: Compass, color: "text-[var(--accent-1)]", title: "Hackathon Vision", body: settings?.aboutVision },
              { icon: Target, color: "text-[var(--accent-2)]", title: "24-Hour Mission", body: settings?.aboutMission },
              { icon: Users, color: "text-[var(--accent-3)]", title: "Who Can Join", body: settings?.aboutWhoCanJoin },
            ].map((card) => (
              <TiltCard key={card.title} className="glass-panel h-full rounded-3xl p-6 sm:p-7">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--chip-bg)]">
                  <card.icon className={`h-6 w-6 ${card.color}`} />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-[var(--text-primary)]">{card.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">{card.body}</p>
              </TiltCard>
            ))}
          </div>

          {/* 6 Evaluation Criteria from Proposal Letter */}
          <div className="mt-12">
            <div className="mb-6 text-center">
              <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[var(--accent-2)]">
                Official Jury Evaluation Criteria
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {criteriaList.map((crit, idx) => {
                const Icon = CRITERIA_ICONS[idx % CRITERIA_ICONS.length]!;
                return (
                  <div key={crit} className="glass-panel flex items-start gap-3.5 rounded-2xl p-4 sm:p-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] text-[var(--accent-1)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-display text-sm font-bold text-[var(--text-primary)] sm:text-base">{crit}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                        {CRITERIA_DESCS[idx % CRITERIA_DESCS.length]}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Solo vs Team */}
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <div className="glass-panel rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-1)]">
                  <User className="h-4 w-4" /> Solo Builder
                </span>
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-3 py-1 font-mono text-xs font-bold text-[var(--accent-1)]">
                  {formatCurrency(settings?.individualFee ?? 200, settings?.currency)}
                </span>
              </div>
              <h3 className="mt-3 font-display text-xl font-bold sm:text-2xl">Individual Participation</h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-1)]" /> Full creative control across all 4 phases.</li>
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-1)]" /> Digital pass & participation certificate included.</li>
              </ul>
            </div>

            <div className="glass-panel rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-2)]">
                  <Users className="h-4 w-4" /> Team ({settings?.minTeamSize ?? 2}–{settings?.maxTeamSize ?? 4})
                </span>
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-3 py-1 font-mono text-xs font-bold text-[var(--accent-2)]">
                  {settings?.feeMode === "PER_PERSON"
                    ? `${formatCurrency(settings.teamFeePerMember, settings.currency)} / member`
                    : `${formatCurrency(settings?.teamFeeFlat ?? 600, settings?.currency)} / team`}
                </span>
              </div>
              <h3 className="mt-3 font-display text-xl font-bold sm:text-2xl">Team Participation</h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-2)]" /> One leader registers the entire squad in one flow.</li>
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-2)]" /> Single verified UPI payment & consolidated pass.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 3. TRACKS ==================== */}
      <section id="tracks" className="relative py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-end">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-2)]">
                // 02 • Innovation Tracks
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
                Choose Your <span className="text-gradient-cyber">Domain</span>
              </h2>
            </div>
            <p className="max-w-md text-xs text-[var(--text-muted)] sm:text-sm">
              Managed live by TECH TITANS via the Admin Dashboard. Tap any track to jump straight to registration.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tracks.map((track, idx) => (
              <TiltCard
                key={track.id}
                glowColor={`${track.accentColor}2e`}
                className="glass-panel group flex h-full flex-col justify-between rounded-3xl p-5 sm:p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 transition-transform duration-300 group-hover:scale-110"
                      style={{ background: `${track.accentColor}22`, color: track.accentColor }}
                    >
                      <DynamicIcon name={track.iconName} className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold sm:text-xl">{track.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{track.description}</p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                  <span className="font-mono text-[11px] font-medium" style={{ color: track.accentColor }}>
                    {track.prizeNote}
                  </span>
                  <Link
                    href={`/register?track=${encodeURIComponent(track.id)}`}
                    className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-[var(--text-primary)] hover:text-[var(--accent-1)]"
                  >
                    Select <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 4. COMPLETE 24-HOUR AGENDA ==================== */}
      <section id="timeline" className="relative py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-1)]">
              // 03 • Official 24-Hour Schedule
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
              Hackathon <span className="text-gradient-cyan">Agenda</span>
            </h2>
            <p className="mt-2 text-xs text-[var(--text-muted)] sm:text-sm">
              11:00 AM kickoff to 11:30 AM Prize Distribution — filter by phase for quick mobile viewing.
            </p>
          </div>

          {/* Horizontal scrollable mobile-friendly phase filter */}
          <div className="mt-7 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:justify-center">
            {agendaPhases.map((ph) => {
              const active = agendaFilter === ph;
              return (
                <button
                  key={ph}
                  type="button"
                  onClick={() => setAgendaFilter(ph)}
                  className={`shrink-0 rounded-full px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-all sm:text-[11px] ${
                    active
                      ? "text-white shadow-md"
                      : "border border-[var(--border-subtle)] bg-[var(--chip-bg)] text-[var(--text-secondary)]"
                  }`}
                  style={active ? { background: "linear-gradient(115deg, var(--accent-1), var(--accent-2))" } : undefined}
                >
                  {ph === "ALL" ? "All (24)" : ph}
                </button>
              );
            })}
          </div>

          <div className="relative mt-8 space-y-3">
            {visibleAgenda.map((item) => (
              <div
                key={item.id}
                className={`glass-panel flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
                  item.isHighlight ? "border-[var(--accent-1)]/50" : ""
                }`}
              >
                <div className="flex items-start gap-3.5 sm:items-center">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                      item.isHighlight
                        ? "border-transparent text-white shadow-md"
                        : "border-[var(--border-subtle)] bg-[var(--chip-bg)] text-[var(--accent-1)]"
                    }`}
                    style={
                      item.isHighlight
                        ? { background: "linear-gradient(135deg, var(--accent-1), var(--accent-2))" }
                        : undefined
                    }
                  >
                    <DynamicIcon name={item.iconName} className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent-1)]">
                        {item.phase}
                      </span>
                      <span className="rounded-md bg-[var(--chip-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] sm:hidden">
                        {item.dateLabel}
                      </span>
                    </div>
                    <h3 className="mt-0.5 font-display text-sm font-bold sm:text-base">{item.title}</h3>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{item.description}</p>
                  </div>
                </div>
                <span className="hidden shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-3.5 py-2 font-mono text-xs font-semibold text-[var(--accent-2)] sm:inline-block">
                  {item.dateLabel}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 5. PRIZES & 3D TROPHY STAGE ==================== */}
      <section id="prizes" className="relative py-16 sm:py-24">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-3)]">
              // 04 • Prizes & Recognition
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
              Trophies & <span className="text-gradient-cyber">Rewards</span>
            </h2>
          </div>

          <div className="glass-panel-strong mt-8 overflow-hidden rounded-3xl p-4 sm:p-6">
            <TrophyScene activeTier={activeTrophy} />
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {(["SECOND", "FIRST", "THIRD"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setActiveTrophy(tier)}
                  className={`min-h-[38px] rounded-full px-4 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-all sm:text-[11px] ${
                    activeTrophy === tier
                      ? "text-white shadow-md"
                      : "border border-[var(--border-subtle)] bg-[var(--chip-bg)] text-[var(--text-secondary)]"
                  }`}
                  style={activeTrophy === tier ? { background: "linear-gradient(115deg, var(--accent-1), var(--accent-2))" } : undefined}
                >
                  {tier === "FIRST" ? "1st • Winner" : tier === "SECOND" ? "2nd • Runner-Up" : "3rd • 2nd Runner-Up"}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {topPrizes.map((prize) => {
              const tierKey = prize.tier as "FIRST" | "SECOND" | "THIRD";
              return (
                <div
                  key={prize.id}
                  onMouseEnter={() => setActiveTrophy(tierKey)}
                  onClick={() => setActiveTrophy(tierKey)}
                  className={`glass-panel cursor-pointer rounded-3xl p-6 transition-all hover:-translate-y-1 ${
                    activeTrophy === tierKey ? "border-[var(--accent-1)]" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold tracking-[0.2em] text-[var(--accent-3)]">
                      {prize.rankLabel}
                    </span>
                    <Trophy className="h-5 w-5 text-[var(--accent-3)]" />
                  </div>
                  <h3 className="mt-3 font-display text-xl font-bold">{prize.title}</h3>
                  <div className="mt-1 font-display text-2xl font-bold text-gradient-cyan">{prize.amountText}</div>
                  <p className="mt-2.5 text-sm text-[var(--text-secondary)]">{prize.perks}</p>
                </div>
              );
            })}
          </div>

          {specialPrizes.length > 0 && (
            <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {specialPrizes.map((sp) => (
                <div key={sp.id} className="glass-panel rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent-1)]">
                    {sp.tier === "PERK" ? <Sparkles className="h-3.5 w-3.5" /> : <Award className="h-3.5 w-3.5" />}
                    {sp.rankLabel}
                  </div>
                  <h4 className="mt-2 font-display text-base font-bold">{sp.title}</h4>
                  <div className="mt-1 font-mono text-xs font-semibold text-[var(--accent-3)]">{sp.amountText}</div>
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">{sp.perks}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ==================== 6. SPONSORS & HOST ==================== */}
      <section id="sponsors" className="relative overflow-hidden py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-2)]">
              // 05 • Organizers & Partners
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
              Hosted & <span className="text-gradient-cyber">Powered By</span>
            </h2>
          </div>

          {sponsors.length > 0 && (
            <div className="relative mt-8 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] py-3.5">
              <div className="animate-marquee flex w-max gap-10 px-4">
                {[...sponsors, ...sponsors].map((s, idx) => (
                  <span key={`${s.id}-${idx}`} className="whitespace-nowrap font-display text-sm font-bold tracking-[0.2em] text-[var(--text-muted)]">
                    {s.logoText}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-10 space-y-8">
            {SPONSOR_TIERS.map((tier) => {
              const items = sponsors.filter((s) => s.tier === tier.key);
              if (items.length === 0) return null;
              return (
                <div key={tier.key}>
                  <div className="mb-3.5 flex items-center gap-3">
                    <span className={`rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] ${tier.accent}`}>
                      {tier.label}
                    </span>
                    <div className="h-[1px] flex-1 bg-[var(--border-subtle)]" />
                  </div>
                  <div className={`grid gap-4 ${tier.cols}`}>
                    {items.map((sponsor) => (
                      <div key={sponsor.id} className="glass-panel flex flex-col justify-between rounded-2xl p-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-lg font-bold tracking-[0.14em]">{sponsor.logoText}</span>
                          {sponsor.websiteUrl && (
                            <a href={sponsor.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--text-muted)] hover:text-[var(--accent-1)]">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                        <p className="mt-2 text-xs text-[var(--text-secondary)]">{sponsor.description || sponsor.name}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== 7. FAQ ==================== */}
      <section id="faq" className="relative py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-1)]">
              // 06 • FAQ
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
              Quick <span className="text-gradient-cyan">Answers</span>
            </h2>
          </div>

          <div className="mt-7 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:justify-center">
            {faqCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFaqCategory(cat)}
                className={`shrink-0 rounded-full px-4 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] ${
                  faqCategory === cat
                    ? "text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--chip-bg)] text-[var(--text-secondary)]"
                }`}
                style={faqCategory === cat ? { background: "linear-gradient(115deg, var(--accent-1), var(--accent-2))" } : undefined}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="mt-7 space-y-3">
            {visibleFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="glass-panel overflow-hidden rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                    className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <div>
                      <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--accent-1)]">{faq.category}</span>
                      <h3 className="mt-0.5 font-display text-sm font-semibold sm:text-base">{faq.question}</h3>
                    </div>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-[var(--text-muted)] transition-transform ${isOpen ? "rotate-180 text-[var(--accent-1)]" : ""}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <p className="border-t border-[var(--border-subtle)] px-5 py-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== 8. FINAL CTA ==================== */}
      <section className="relative py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="glass-panel-strong rounded-[2rem] p-8 text-center sm:p-14">
            <span className="font-mono text-xs uppercase tracking-[0.26em] text-[var(--accent-1)]">
              Keep Coding, Keep Innovating!
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold sm:text-5xl">
              Join <span className="text-gradient-cyber">{eventName}</span> Today
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--text-secondary)]">
              Register solo or as a team, pay securely via our verified official UPI QR code, and track verification inside your dashboard.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-8 py-3.5 font-display text-sm font-bold uppercase tracking-[0.14em] text-white shadow-xl"
                style={{ background: "linear-gradient(115deg, var(--accent-1), var(--accent-2))" }}
              >
                Start Registration <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-7 py-3.5 font-display text-sm font-semibold uppercase tracking-[0.12em]"
              >
                Participant Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer settings={settings} />
      <MobileDock />
    </div>
  );
}
