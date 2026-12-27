"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Users,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Lock,
  Sparkles,
  Eye,
  EyeOff,
} from "lucide-react";
import type { PublicEventData } from "@/lib/public-data";
import { formatCurrency } from "@/lib/format";
import { DynamicIcon } from "./DynamicIcon";
import { RegistrationChallenge } from "./RegistrationChallenge";
import { Navbar } from "./ui/Navbar";

interface MemberDraft {
  fullName: string;
  email: string;
  roleLabel: string;
}

const YEARS = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
  "5th Year / Dual",
  "Postgraduate (M.Tech/M.Sc/MCA)",
  "PhD / Research",
  "Independent / Graduate",
];

export function RegisterWizard({
  data,
  initialTrackId, siteKey,
}: {
  data: PublicEventData;
  initialTrackId?: string;
  siteKey?: string;
}) {
  const router = useRouter();
  const { settings, tracks } = data;
  const minTeam = settings?.minTeamSize ?? 2;
  const maxTeam = settings?.maxTeamSize ?? 4;
  const currency = settings?.currency || "INR";

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Step 1
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [college, setCollege] = useState("");
  const [department, setDepartment] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("3rd Year");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("India");

  // Step 2
  const [participationType, setParticipationType] = useState<"INDIVIDUAL" | "TEAM">("TEAM");
  const [teamName, setTeamName] = useState("");
  const [teamSize, setTeamSize] = useState<number>(Math.max(minTeam, 2));
  const [members, setMembers] = useState<MemberDraft[]>(() =>
    Array.from({ length: Math.max(1, minTeam - 1) }, () => ({ fullName: "", email: "", roleLabel: "Developer" }))
  );
  const [trackId, setTrackId] = useState<string>(
    tracks.some((t) => t.id === initialTrackId) ? initialTrackId! : tracks[0]?.id || ""
  );

  // Step 3
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);

  const selectedTrack = useMemo(
    () => tracks.find((t) => t.id === trackId) || null,
    [tracks, trackId]
  );

  const calculatedFee = useMemo(() => {
    if (!settings) return 0;
    if (participationType === "INDIVIDUAL") return settings.individualFee;
    if (settings.feeMode === "PER_PERSON") return settings.teamFeePerMember * teamSize;
    return settings.teamFeeFlat;
  }, [settings, participationType, teamSize]);

  function handleTeamSizeChange(nextSize: number) {
    setTeamSize(nextSize);
    const neededExtra = Math.max(0, nextSize - 1);
    setMembers((prev) => {
      const next = [...prev];
      while (next.length < neededExtra) {
        next.push({ fullName: "", email: "", roleLabel: "Member" });
      }
      return next.slice(0, neededExtra);
    });
  }

  function updateMember(index: number, field: keyof MemberDraft, val: string) {
    setMembers((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: val } : m))
    );
  }

  function validateStep1(): string | null {
    if (fullName.trim().length < 2) return "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Enter a valid email address.";
    if (!/^\+?(?:\d[ -]?){9,14}\d$/.test(mobile.trim())) return "Enter a valid mobile number (10–15 digits).";
    if (college.trim().length < 2) return "Enter your college / university name.";
    if (department.trim().length < 2) return "Enter your department.";
    if (!yearOfStudy) return "Select your year of study.";
    if (city.trim().length < 2) return "Enter your city.";
    if (country.trim().length < 2) return "Enter your country.";
    return null;
  }

  function validateStep2(): string | null {
    if (!trackId) return "Please choose a hackathon innovation track.";
    if (participationType === "TEAM") {
      if (teamName.trim().length < 2) return "Enter your team name (at least 2 characters).";
      const seen = new Set<string>([email.trim().toLowerCase()]);
      for (let i = 0; i < members.length; i++) {
        const m = members[i]!;
        if (m.fullName.trim().length < 2) return `Enter full name for Team Member ${i + 2}.`;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email.trim()))
          return `Enter a valid email address for Team Member ${i + 2}.`;
        const low = m.email.trim().toLowerCase();
        if (seen.has(low)) return `Duplicate email detected for Team Member ${i + 2}.`;
        seen.add(low);
      }
    }
    return null;
  }

  function goNext() {
    setError(null);
    if (step === 1) {
      const msg = validateStep1();
      if (msg) return setError(msg);
      setStep(2);
    } else if (step === 2) {
      const msg = validateStep2();
      if (msg) return setError(msg);
      setStep(3);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const err1 = validateStep1();
    if (err1) {
      setStep(1);
      return setError(err1);
    }
    const err2 = validateStep2();
    if (err2) {
      setStep(2);
      return setError(err2);
    }
    if (password.length < 8) return setError("Password must be at least 8 characters long.");
    if (password !== confirmPassword) return setError("Passwords do not match.");
    if (!agreedTerms) return setError("Please accept the Terms, Rules, and Refund Policy to continue.");

    if (siteKey && !token) return setError("Complete the security check first.");
    setSubmitting(true);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          mobile: mobile.trim(),
          college: college.trim(),
          department: department.trim(),
          yearOfStudy,
          city: city.trim(),
          country: country.trim(),
          participationType,
          trackId,
          teamName: participationType === "TEAM" ? teamName.trim() : "",
          teamSize: participationType === "TEAM" ? teamSize : 1,
          members: participationType === "TEAM" ? members : [],
          password,
          agreedTerms: true,
          turnstileToken: token,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to complete registration.");
        setSubmitting(false); setToken(""); setAttempt(n => n + 1);
        return;
      }
      router.push(`/register/payment/${encodeURIComponent(json.registrationCode)}`);
    } catch {
      setError("Network error while submitting registration. Please retry.");
      setSubmitting(false); setToken(""); setAttempt(n => n + 1);
    }
  }

  if (settings && !settings.isRegistrationOpen) {
    return (
      <div className="min-h-screen bg-[#04050a]">
        <Navbar eventName={settings.eventName} isRegistrationOpen={false} />
        <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-4 text-center">
          <div className="glass-panel-strong rounded-3xl p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/10 text-amber-300">
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="mt-5 font-display text-3xl font-bold text-white">Registrations Closed</h1>
            <p className="mt-3 text-sm text-slate-300">
              The organizing team has closed new registrations for {settings.eventName}. Already registered? Sign in to check your dashboard and payment status.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/login"
                className="rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3 text-sm font-bold text-slate-950"
              >
                Sign In
              </Link>
              <Link
                href="/"
                className="rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white"
              >
                Back Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const stepsMeta = [
    { num: 1, label: "Personal Info" },
    { num: 2, label: "Participation" },
    { num: 3, label: "Review & Account" },
  ];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#04050a] pb-20">
      <div className="cyber-grid pointer-events-none fixed inset-0 opacity-40" />
      <div className="pointer-events-none fixed -left-40 top-20 h-96 w-96 rounded-full bg-cyan-500/15 blur-[130px]" />
      <div className="pointer-events-none fixed -right-40 bottom-10 h-96 w-96 rounded-full bg-violet-600/18 blur-[130px]" />

      <Navbar
        eventName={settings?.eventName || "VISTARAX 2K26"}
        isRegistrationOpen={settings?.isRegistrationOpen ?? true}
      />

      <main className="relative z-10 mx-auto max-w-4xl px-4 pb-24 pt-24 sm:px-6 sm:pt-28">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-300">
            <Sparkles className="h-3 w-3" /> Official Registration Portal
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold text-white sm:text-5xl">
            Register For <span className="text-gradient-cyber">{settings?.eventName || "VISTARAX 2K26"}</span>
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-cyan-300 hover:underline">
              Sign in to view your dashboard & payment
            </Link>
          </p>
        </div>

        {/* Step Indicator */}
        <div className="mt-10 flex items-center justify-between gap-2">
          {stepsMeta.map((s, idx) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <div key={s.num} className="flex flex-1 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (s.num < step) setStep(s.num as 1 | 2 | 3);
                  }}
                  className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-all sm:px-4 ${
                    active
                      ? "border-cyan-400/60 bg-cyan-500/15 shadow-[0_0_24px_-6px_rgba(0,240,255,0.45)]"
                      : done
                      ? "border-emerald-400/40 bg-emerald-500/10"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                      done
                        ? "bg-emerald-400 text-slate-950"
                        : active
                        ? "bg-cyan-400 text-slate-950"
                        : "bg-white/10 text-slate-400"
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-4 w-4" /> : s.num}
                  </span>
                  <span className="hidden text-xs font-semibold uppercase tracking-wider text-white sm:inline">
                    {s.label}
                  </span>
                </button>
                {idx < stepsMeta.length - 1 && (
                  <div
                    className={`h-[2px] flex-1 rounded-full ${
                      step > s.num ? "bg-emerald-400/60" : "bg-white/10"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Form Card */}
        <form onSubmit={handleSubmit} className="glass-panel-strong mt-6 rounded-3xl p-6 sm:p-10">
          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/10 p-4 text-sm text-rose-200">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Step 1: Personal Information
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    If registering as a team, enter the Team Leader&apos;s personal details here.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Full Name *
                    </label>
                    <input
                      className="cyber-input"
                      placeholder="e.g., Aarav Nair"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      className="cyber-input"
                      placeholder="you@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      className="cyber-input"
                      placeholder="+91 98765 43210"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      College / University *
                    </label>
                    <input
                      className="cyber-input"
                      placeholder="e.g., NIT Surathkal"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Department *
                    </label>
                    <input
                      className="cyber-input"
                      placeholder="e.g., Computer Science & AI"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Year of Study *
                    </label>
                    <select
                      className="cyber-input"
                      value={yearOfStudy}
                      onChange={(e) => setYearOfStudy(e.target.value)}
                    >
                      {YEARS.map((y) => (
                        <option key={y} value={y} className="bg-[#090d18]">
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      City *
                    </label>
                    <input
                      className="cyber-input"
                      placeholder="e.g., Bengaluru"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Country *
                    </label>
                    <input
                      className="cyber-input"
                      placeholder="India"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Step 2: Participation & Track Details
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Choose solo or squad participation and select your innovation track.
                  </p>
                </div>

                {/* Participation Type Switch */}
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    {
                      key: "INDIVIDUAL" as const,
                      title: "Individual",
                      desc: "Compete solo & ship your own build.",
                      fee: formatCurrency(settings?.individualFee ?? 299, currency),
                      Icon: User,
                    },
                    {
                      key: "TEAM" as const,
                      title: `Team (${minTeam}–${maxTeam} Members)`,
                      desc: "Register your squad under one payment.",
                      fee:
                        settings?.feeMode === "PER_PERSON"
                          ? `${formatCurrency(settings.teamFeePerMember, currency)} / member`
                          : `${formatCurrency(settings?.teamFeeFlat ?? 799, currency)} flat`,
                      Icon: Users,
                    },
                  ].map((opt) => {
                    const selected = participationType === opt.key;
                    return (
                      <button
                        type="button"
                        key={opt.key}
                        onClick={() => setParticipationType(opt.key)}
                        className={`flex items-start justify-between rounded-2xl border p-5 text-left transition-all ${
                          selected
                            ? "border-cyan-400/70 bg-cyan-500/12 shadow-[0_0_28px_-8px_rgba(0,240,255,0.4)]"
                            : "border-white/10 bg-white/[0.03] hover:border-white/25"
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2 text-white">
                            <opt.Icon className={`h-5 w-5 ${selected ? "text-cyan-400" : "text-slate-400"}`} />
                            <span className="font-display text-lg font-bold">{opt.title}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">{opt.desc}</p>
                        </div>
                        <span className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1 font-mono text-xs font-bold text-cyan-300">
                          {opt.fee}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Dynamic Team Fields */}
                {participationType === "TEAM" && (
                  <div className="space-y-4 rounded-2xl border border-violet-400/25 bg-violet-500/[0.05] p-5">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-violet-200">
                          Team Name *
                        </label>
                        <input
                          className="cyber-input"
                          placeholder="e.g., Quantum Pulse"
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-violet-200">
                          Team Size *
                        </label>
                        <select
                          className="cyber-input"
                          value={teamSize}
                          onChange={(e) => handleTeamSizeChange(Number(e.target.value))}
                        >
                          {Array.from({ length: maxTeam - minTeam + 1 }, (_, i) => minTeam + i).map(
                            (sz) => (
                              <option key={sz} value={sz} className="bg-[#090d18]">
                                {sz} Members
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-slate-300">
                      <strong className="text-cyan-300">Member 1 (Team Leader):</strong>{" "}
                      {fullName || "—"} ({email || "—"})
                    </div>

                    <div className="space-y-3">
                      {members.map((member, idx) => (
                        <div
                          key={idx}
                          className="grid gap-3 rounded-xl border border-white/10 bg-black/25 p-3.5 sm:grid-cols-3"
                        >
                          <div>
                            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                              Member {idx + 2} Name *
                            </label>
                            <input
                              className="cyber-input py-2 text-sm"
                              placeholder="Full Name"
                              value={member.fullName}
                              onChange={(e) => updateMember(idx, "fullName", e.target.value)}
                              required
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                              Member {idx + 2} Email *
                            </label>
                            <input
                              type="email"
                              className="cyber-input py-2 text-sm"
                              placeholder="member@college.edu"
                              value={member.email}
                              onChange={(e) => updateMember(idx, "email", e.target.value)}
                              required
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                              Role
                            </label>
                            <input
                              className="cyber-input py-2 text-sm"
                              placeholder="e.g., Designer / ML"
                              value={member.roleLabel}
                              onChange={(e) => updateMember(idx, "roleLabel", e.target.value)}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Track Selector */}
                <div>
                  <label className="mb-2.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Select Hackathon Track *
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {tracks.map((track) => {
                      const active = track.id === trackId;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => setTrackId(track.id)}
                          className={`rounded-2xl border p-4 text-left transition-all ${
                            active
                              ? "border-cyan-400/70 bg-cyan-500/12 shadow-[0_0_24px_-8px_rgba(0,240,255,0.4)]"
                              : "border-white/10 bg-white/[0.02] hover:border-white/25"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-8 w-8 items-center justify-center rounded-xl"
                              style={{ background: `${track.accentColor}22`, color: track.accentColor }}
                            >
                              <DynamicIcon name={track.iconName} className="h-4 w-4" />
                            </span>
                            <span className="font-display text-sm font-bold text-white">
                              {track.title}
                            </span>
                          </div>
                          <p className="mt-2 line-clamp-2 text-xs text-slate-400">
                            {track.shortDescription}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Fee Preview */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-500/[0.06] px-5 py-4">
                  <span className="text-sm text-slate-300">
                    Estimated Registration Fee (verified server-side):
                  </span>
                  <span className="font-display text-2xl font-bold text-cyan-300">
                    {formatCurrency(calculatedFee, currency)}
                  </span>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Step 3: Create Account & Review Summary
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Set a password to track payment verification and download your pass in the Participant Dashboard.
                  </p>
                </div>

                {/* Summary Box */}
                <div className="grid gap-4 rounded-2xl border border-white/10 bg-black/30 p-5 sm:grid-cols-2">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-400">
                      Applicant / Leader
                    </div>
                    <div className="mt-1 font-semibold text-white">{fullName}</div>
                    <div className="text-xs text-slate-400">{email} • {mobile}</div>
                    <div className="mt-1 text-xs text-slate-400">
                      {college} — {department} ({yearOfStudy})
                    </div>
                    <div className="text-xs text-slate-400">{city}, {country}</div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-violet-400">
                      Participation & Fee
                    </div>
                    <div className="mt-1 font-semibold text-white">
                      {participationType === "TEAM" ? `Team: ${teamName} (${teamSize} members)` : "Individual (Solo)"}
                    </div>
                    <div className="text-xs text-slate-300">Track: {selectedTrack?.title || "—"}</div>
                    {participationType === "TEAM" && (
                      <div className="mt-1 text-xs text-slate-400">
                        Members: {members.map((m) => m.fullName).join(", ")}
                      </div>
                    )}
                    <div className="mt-2 font-mono text-lg font-bold text-cyan-300">
                      Total Due: {formatCurrency(calculatedFee, currency)}
                    </div>
                  </div>
                </div>

                {/* Password */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Dashboard Password (min 8 chars) *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        className="cyber-input pr-11"
                        placeholder="Create a strong password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Confirm Password *
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      className="cyber-input"
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {siteKey && <RegistrationChallenge key={attempt} siteKey={siteKey} onToken={setToken} />}
                {/* Terms */}
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-white/20 accent-cyan-400"
                  />
                  <span>
                    I confirm all details above are accurate and agree to the{" "}
                    <Link href="/legal/terms" target="_blank" className="text-cyan-300 underline">
                      Terms & Conditions
                    </Link>
                    ,{" "}
                    <Link href="/legal/privacy" target="_blank" className="text-cyan-300 underline">
                      Privacy Policy
                    </Link>
                    , and{" "}
                    <Link href="/legal/refund" target="_blank" className="text-cyan-300 underline">
                      Refund Policy
                    </Link>
                    . I understand my payment will be manually verified after I upload the receipt on the next screen.
                  </span>
                </label>

                <div className="flex items-center gap-2 text-xs text-emerald-300">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  Submitting generates your unique Registration ID and redirects you to the official QR Payment step.
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Controls */}
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-white/10 pt-6">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep((s) => (s - 1) as 1 | 2 | 3);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:border-white/30"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
            ) : (
              <Link href="/" className="text-sm text-slate-400 hover:text-white">
                Cancel
              </Link>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3 font-display text-sm font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_24px_-6px_rgba(0,240,255,0.65)] transition-transform hover:scale-[1.02]"
              >
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-500 px-7 py-3.5 font-display text-sm font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_28px_-6px_rgba(0,240,255,0.75)] transition-transform hover:scale-[1.02] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Creating Registration...
                  </>
                ) : (
                  <>
                    Proceed To QR Payment <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}
