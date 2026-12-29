"use client";

import { FeePanel } from "./FeePanel";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { motion, useScroll, useSpring, AnimatePresence } from "framer-motion";
import {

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

  Zap,
  User,
  Lightbulb,
  Cpu,
  Gauge,
  TrendingUp,
  Presentation,

} from "lucide-react";
import type { PublicEventData } from "@/lib/public-data";

import { DynamicIcon } from "./DynamicIcon";
import { Navbar } from "./ui/Navbar";
import { Footer } from "./ui/Footer";
import { MobileDock } from "./ui/MobileDock";
import { ParticleField } from "./ui/ParticleField";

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
  const { settings, tracks, timeline, prizes, sponsors, faqs, registrationUrl } = data;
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

      <Navbar eventName={eventName} />

      {/* ==================== 1. FULL-SCREEN HERO ==================== */}
      <section
        id="home"
        className="relative flex min-h-[calc(100svh-1rem)] items-center overflow-hidden pt-28 pb-14 sm:pb-16"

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
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-center lg:col-span-7 lg:text-left"
          >
            {/* University & Organizer Pill */}
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-1)] backdrop-blur-md sm:text-xs">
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

            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-base lg:mx-0 lg:text-lg">
              {settings?.heroSubtitle ||
                "A 24-hour flagship hackathon organized by TECH TITANS, Dept. of Information Technology, DSU."}
            </p>

            {/* Quick Event Meta Pills — crisp wrapping on mobile */}
            <div className="mt-5 flex flex-wrap justify-center gap-2 text-xs sm:text-xs lg:justify-start">
              <span className="glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-2">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--accent-1)]" />
                Dates to be announced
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
                <a
                  href={registrationUrl || "#tracks"} rel="noreferrer"
                  className="animate-shimmer group inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl px-7 py-3.5 font-display text-sm font-bold uppercase tracking-[0.14em] text-white shadow-xl transition-transform hover:scale-[1.03] sm:w-auto"
                  style={{
                    background: "linear-gradient(115deg, var(--accent-1), var(--accent-2), var(--accent-1))",
                  }}
                >
                  <span>{registrationUrl ? "Register now" : "Explore tracks"}</span>

                </a>
              </MagneticButton>

              <a
                href="#timeline"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-6 py-3.5 font-display text-sm font-semibold uppercase tracking-[0.12em] text-[var(--text-primary)] backdrop-blur-md transition-all hover:border-[var(--accent-1)]"
              >
                View 24h Agenda

              </a>
            </div>

              <a className="mt-5 inline-block text-sm font-semibold text-[var(--text-secondary)] underline underline-offset-4" href="#registration">{registrationUrl ? "Registration open · ₹300 per person" : "Registration is currently closed · View fees"}</a>

          </motion.div>

          {/* 3D Interactive Core + Floating Glass Badges */}
          <motion.div
            initial={false}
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
              <div className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-1)]">Sprint</div>
              <div className="font-display text-sm font-bold text-[var(--text-primary)]">24 Hours</div>
            </div>
            <div className="animate-bob-slow glass-panel pointer-events-none absolute bottom-12 right-2 hidden rounded-2xl px-3.5 py-2 sm:block">
              <div className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-3)]">Team size</div>
              <div className="flex items-center gap-1 font-display text-xs font-bold text-[var(--text-primary)]">
                <Users className="h-4 w-4" /> Solo or 2–4 members
              </div>
            </div>

          </motion.div>
        </div>
      </section>

      {/* ==================== STATS STRIP ==================== */}
      <section className="relative border-y border-[var(--border-subtle)] bg-[var(--bg-section-alt)] py-8 backdrop-blur-xl sm:py-10">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { label: "Total Duration", value: "24 HRS", accent: "text-[var(--accent-1)]" },
            { label: "Build Phases", value: "4 Phases", accent: "text-[var(--accent-2)]" },
            { label: "Judging Criteria", value: "6 Criteria", accent: "text-[var(--accent-3)]" },
            { label: "Innovation Tracks", value: String(tracks.length), accent: "text-emerald-400" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className={`font-display text-2xl font-bold sm:text-4xl ${stat.accent}`}>
                <AnimatedCounter value={stat.value} />
              </div>
              <div className="mt-1 font-mono text-xs uppercase tracking-[0.2em] text-[var(--text-muted)] sm:text-xs">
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
              About {eventName}
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
              Innovate. Collaborate. <span className="text-gradient-cyan">Excel.</span>
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)] sm:text-base">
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
                <p className="mt-2.5 text-base leading-relaxed text-[var(--text-secondary)]">{card.body}</p>
              </TiltCard>
            ))}
          </div>

          {/* 6 Evaluation Criteria from Proposal Letter */}
          <div className="mt-12">
            <div className="mb-6 text-center">
              <span className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--accent-2)]">
                Judging criteria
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
                      <p className="mt-1 text-base leading-relaxed text-[var(--text-muted)]">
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
                  ₹300
                </span>
              </div>
              <h3 className="mt-3 font-display text-xl font-bold sm:text-2xl">Individual Participation</h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-1)]" /> Full creative control across all 4 phases.</li>
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-1)]" /> Plan, build and present your own prototype.</li>
              </ul>
            </div>

            <div className="glass-panel rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-2)]">
                  <Users className="h-4 w-4" /> Team
                </span>
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-3 py-1 font-mono text-xs font-bold text-[var(--accent-2)]">
                  ₹600–₹1,200

                </span>
              </div>
              <h3 className="mt-3 font-display text-xl font-bold sm:text-2xl">Team Participation</h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-2)]" /> Share the design, coding and testing work.</li>
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-2)]" /> Present a single working prototype together.</li>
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
              Innovation Tracks
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
                Choose Your <span className="text-gradient-cyber">Domain</span>
              </h2>
            </div>
            <p className="max-w-md text-base text-[var(--text-secondary)] sm:text-sm">
              Pick the track that fits your idea. Choose Open Innovation if your project crosses disciplines.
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
                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold sm:text-xl">{track.title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-[var(--text-secondary)]">{track.description}</p>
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
              Provisional schedule
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
              Hackathon <span className="text-gradient-cyan">Agenda</span>
            </h2>
            <p className="mt-2 text-base text-[var(--text-secondary)] sm:text-sm">
              Provisional schedule in Indian Standard Time (IST). The event starts at 11 am and wraps up at 11:30 am the following day.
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
                  aria-pressed={active}
                  onClick={() => setAgendaFilter(ph)}
                  className={`shrink-0 rounded-full px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[0.16em] transition-all sm:text-xs ${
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
                      <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[var(--accent-1)]">
                        {item.phase}
                      </span>
                      <span className="rounded-md bg-[var(--chip-bg)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)] sm:hidden">
                        {item.dateLabel}
                      </span>
                    </div>
                    <h3 className="mt-0.5 font-display text-sm font-bold sm:text-base">{item.title}</h3>
                    <p className="mt-0.5 text-base text-[var(--text-secondary)]">{item.description}</p>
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
              Prizes & Recognition
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
              Prizes & <span className="text-gradient-cyber">Recognition</span>
            </h2>
            <p className="mt-3 text-base text-[var(--text-secondary)]">Tech Titans will announce prize details separately.</p>
          </div>

          <div className="glass-panel-strong mt-8 overflow-hidden rounded-3xl p-4 sm:p-6">
            <TrophyScene activeTier={activeTrophy} />
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {(["SECOND", "FIRST", "THIRD"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  aria-pressed={activeTrophy === tier}
                  onClick={() => setActiveTrophy(tier)}
                  className={`min-h-[38px] rounded-full px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.16em] transition-all sm:text-xs ${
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

                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* ==================== 6. SPONSORS & HOST ==================== */}
      <section id="sponsors" className="relative overflow-hidden py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-2)]">
              Organizers
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
              Hosted <span className="text-gradient-cyber">By</span>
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
                    <span className={`rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase tracking-[0.2em] ${tier.accent}`}>
                      {tier.label}
                    </span>
                    <div className="h-[1px] flex-1 bg-[var(--border-subtle)]" />
                  </div>
                  <div className={`grid gap-4 ${tier.cols}`}>
                    {items.map((sponsor) => (
                      <div key={sponsor.id} className="glass-panel flex flex-col justify-between rounded-2xl p-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-lg font-bold tracking-[0.14em]">{sponsor.logoText}</span>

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
              FAQ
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
                aria-pressed={faqCategory === cat}
                onClick={() => setFaqCategory(cat)}
                className={`shrink-0 rounded-full px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.16em] ${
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
                      <span className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-1)]">{faq.category}</span>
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
                        <p className="border-t border-[var(--border-subtle)] px-5 py-4 text-base leading-relaxed text-[var(--text-secondary)]">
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
      <section id="registration" className="relative py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="glass-panel-strong rounded-[2rem] p-5 text-center sm:p-12">
            <span className="font-mono text-xs uppercase tracking-[0.26em] text-[var(--accent-1)]">
              {eventName}
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold sm:text-5xl">
              {registrationUrl ? <>Register for <span className="text-gradient-cyber">VISTARAX</span></> : <>Registration is <span className="text-gradient-cyber">closed</span></>}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--text-secondary)]">
              {registrationUrl
                ? "Sign in with Google and submit one form for your team. Have each person’s name, year, department, college, email and phone ready. Pay the team total once in the form, then submit your UTR and receipt. The organizer will check the bank credit."
                : "We’re not accepting entries or payments yet. Please wait for the official announcement from Tech Titans before sending money or sharing personal details."}
            </p>
            <FeePanel portal={registrationUrl} />
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href={registrationUrl || "#faq"} rel="noreferrer"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-8 py-3.5 font-display text-sm font-bold uppercase tracking-[0.14em] text-white shadow-xl"
                style={{ background: "linear-gradient(115deg, var(--accent-1), var(--accent-2))" }}
              >
                {registrationUrl ? "Open registration form" : "Read the FAQ"}
              </a>
              <a
                href="#home"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-7 py-3.5 font-display text-sm font-semibold uppercase tracking-[0.12em]"
              >
                Back to top
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-3 px-5 pb-9 text-base">
        <strong>Questions? Contact Tech Titans</strong>
        <a className="underline underline-offset-4" href="mailto:techtitan@gmail.com">techtitan@gmail.com</a>
        <a className="underline underline-offset-4" href="tel:+919791557351">+91 97915 57351</a>
      </div>
      <Footer settings={settings} />
      <MobileDock />
    </div>
  );
}
