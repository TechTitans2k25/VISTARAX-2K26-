"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  FileText,
  CreditCard,
  Users,
  Bell,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Shield,
  Save,
  Copy,
  Check,
  Clock,
} from "lucide-react";
import { BrandLogo } from "./ui/BrandLogo";
import {
  formatCurrency,
  formatDateTime,
  formatShortDate,
  PAYMENT_STATUS_META,
  REGISTRATION_STATUS_META,
} from "@/lib/format";

interface DashboardPayload {
  user: { id: string; email: string; fullName: string; role: string };
  participant: {
    id: string;
    fullName: string;
    email: string;
    mobile: string;
    college: string;
    department: string;
    yearOfStudy: string;
    city: string;
    country: string;
    registration: {
      id: string;
      registrationCode: string;
      participationType: string;
      status: string;
      teamNameSnapshot: string | null;
      teamSize: number;
      totalFee: number;
      currency: string;
      track: { id: string; title: string; accentColor: string };
      team: {
        name: string;
        size: number;
        members: Array<{ id: string; fullName: string; email: string; isLeader: boolean; roleLabel: string }>;
      } | null;
      payment: {
        id: string;
        amountExpected: number;
        amountPaid: number | null;
        currency: string;
        utrNumber: string | null;
        status: string;
        rejectionReason: string | null;
        submittedAt: string | null;
        verifiedAt: string | null;
        proofs: Array<{ id: string; originalFilename: string; uploadedAt: string }>;
      } | null;
    } | null;
  } | null;
  announcements: Array<{
    id: string;
    title: string;
    message: string;
    priority: string;
    createdAt: string;
  }>;
  timeline: Array<{
    id: string;
    phase: string;
    title: string;
    dateLabel: string;
    isHighlight: boolean;
  }>;
  event: {
    eventName: string;
    editionLabel: string;
    eventStartIso: string;
    eventEndIso: string;
    registrationDeadlineIso: string;
    venueName: string;
    venueCity: string;
    supportEmail: string;
  } | null;
}

const STEPS = [
  { key: "PENDING_PAYMENT", label: "Pending" },
  { key: "PAYMENT_SUBMITTED", label: "Submitted" },
  { key: "VERIFICATION_IN_PROGRESS", label: "Verifying" },
  { key: "PAYMENT_APPROVED", label: "Approved" },
];

export function ParticipantDashboard() {
  const router = useRouter();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Editable profile fields
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [college, setCollege] = useState("");
  const [department, setDepartment] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/participant/dashboard");
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = (await res.json()) as DashboardPayload;
      setData(json);
      if (json.participant) {
        setFullName(json.participant.fullName);
        setMobile(json.participant.mobile);
        setCollege(json.participant.college);
        setDepartment(json.participant.department);
        setYearOfStudy(json.participant.yearOfStudy);
        setCity(json.participant.city);
        setCountry(json.participant.country);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch("/api/participant/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, mobile, college, department, yearOfStudy, city, country }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSaveMsg({ ok: false, text: json.error || "Failed to update profile." });
      } else {
        setSaveMsg({ ok: true, text: "Profile details updated successfully." });
        await load();
      }
    } catch {
      setSaveMsg({ ok: false, text: "Network error while saving profile." });
    } finally {
      setSaving(false);
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#04050a] text-cyan-300">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const reg = data.participant?.registration;
  const payment = reg?.payment;
  const pMeta = PAYMENT_STATUS_META[payment?.status || "PENDING_PAYMENT"] || PAYMENT_STATUS_META.PENDING_PAYMENT!;
  const rMeta = REGISTRATION_STATUS_META[reg?.status || "REGISTERED"] || REGISTRATION_STATUS_META.REGISTERED!;
  const activeStepIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.key === payment?.status)
  );
  const isRejected = payment?.status === "PAYMENT_REJECTED";

  return (
    <div className="relative min-h-screen bg-[#04050a] pb-20">
      <div className="cyber-grid pointer-events-none fixed inset-0 opacity-30" />

      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050814]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <BrandLogo eventName={data.event?.eventName || "VISTARAX 2K26"} />
          <div className="flex items-center gap-2.5">
            {data.user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
              >
                <Shield className="h-3.5 w-3.5" /> Admin Console
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 pt-8 sm:px-6">
        {/* Welcome Hero Card */}
        <div className="glass-panel-strong flex flex-col justify-between gap-6 rounded-3xl p-6 sm:p-8 lg:flex-row lg:items-center">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-cyan-400">
              Participant Command Hub
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              Welcome, <span className="text-gradient-cyan">{data.user.fullName}</span>
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {data.event?.eventName} • {formatShortDate(data.event?.eventStartIso)} –{" "}
              {formatShortDate(data.event?.eventEndIso)} • {data.event?.venueCity}
            </p>
          </div>

          {reg && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => copyCode(reg.registrationCode)}
                className="flex items-center gap-2 rounded-2xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-3 font-mono text-sm font-bold text-cyan-300"
              >
                {reg.registrationCode}
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </button>
              {payment?.status === "PAYMENT_APPROVED" && reg.status === "CONFIRMED" && <Link
                href={`/confirmation/${encodeURIComponent(reg.registrationCode)}`}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white hover:border-cyan-400/40"
              >
                <FileText className="h-4 w-4 text-cyan-400" /> Download Confirmation
              </Link>}
            </div>
          )}
        </div>

        {!reg ? (
          <div className="glass-panel rounded-3xl p-10 text-center">
            <h2 className="font-display text-2xl font-bold text-white">No Registration Found</h2>
            <p className="mt-2 text-sm text-slate-400">
              This account does not have an active participant registration yet.
            </p>
            <Link
              href="/register"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3 text-sm font-bold text-slate-950"
            >
              Register Now
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* LEFT MAIN */}
            <div className="space-y-6 lg:col-span-8">
              {/* Payment Verification Status Card */}
              <div className="glass-panel rounded-3xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="h-5 w-5 text-cyan-400" />
                    <h2 className="font-display text-xl font-bold text-white">
                      Payment Verification Status
                    </h2>
                  </div>
                  <div className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold ${pMeta.bgClass} ${pMeta.colorClass}`}>
                    <span className={`h-2 w-2 rounded-full ${pMeta.dotClass}`} />
                    {pMeta.label}
                  </div>
                </div>

                <p className="mt-2 text-sm text-slate-300">{pMeta.description}</p>

                {isRejected && payment?.rejectionReason && (
                  <div className="mt-4 flex items-start gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/10 p-4 text-sm text-rose-200">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                    <div>
                      <strong className="text-white">Rejection Reason:</strong> {payment.rejectionReason}
                    </div>
                  </div>
                )}

                {/* Visual Step Tracker */}
                {!isRejected && (
                  <div className="mt-6 grid grid-cols-4 gap-2">
                    {STEPS.map((st, idx) => {
                      const reached = idx <= activeStepIdx;
                      return (
                        <div key={st.key} className="text-center">
                          <div
                            className={`h-2 rounded-full ${
                              reached ? "bg-gradient-to-r from-cyan-400 to-emerald-400" : "bg-white/10"
                            }`}
                          />
                          <div
                            className={`mt-2 font-mono text-[10px] uppercase tracking-wider ${
                              reached ? "text-cyan-300" : "text-slate-500"
                            }`}
                          >
                            {st.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-black/30 p-4 text-xs sm:grid-cols-3">
                  <div>
                    <div className="text-slate-500">Expected Fee</div>
                    <div className="mt-0.5 font-mono text-base font-bold text-white">
                      {formatCurrency(payment?.amountExpected ?? reg.totalFee, reg.currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">UTR / Ref ID</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-cyan-300">
                      {payment?.utrNumber || "Not submitted"}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Registration Status</div>
                    <span className={`mt-1 inline-block rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${rMeta.className}`}>
                      {rMeta.label}
                    </span>
                  </div>
                </div>

                {payment?.status !== "PAYMENT_APPROVED" && (
                  <div className="mt-5">
                    <Link
                      href={`/register/payment/${encodeURIComponent(reg.registrationCode)}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-950"
                    >
                      {payment?.status === "PENDING_PAYMENT"
                        ? "Pay via Official QR & Upload Proof"
                        : isRejected
                        ? "Resubmit Valid Payment Proof"
                        : "View Payment Details & Proofs"}
                    </Link>
                  </div>
                )}

                {payment?.proofs && payment.proofs.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-white/10 pt-4">
                    {payment.proofs.map((proof) => (
                      <a
                        key={proof.id}
                        href={`/api/payments/proof/${proof.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-2 pr-3 text-xs hover:border-cyan-400/40"
                      >
                        <img
                          src={`/api/payments/proof/${proof.id}`}
                          alt="Uploaded receipt"
                          className="h-10 w-10 rounded-lg object-cover"
                        />
                        <div>
                          <div className="font-medium text-white">{proof.originalFilename}</div>
                          <div className="text-[10px] text-slate-400">{formatDateTime(proof.uploadedAt)}</div>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Registration & Team Card */}
              <div className="glass-panel rounded-3xl p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Users className="h-5 w-5 text-violet-400" />
                    <h2 className="font-display text-xl font-bold text-white">
                      Registration & Squad Info
                    </h2>
                  </div>
                  <span
                    className="rounded-full border px-3 py-1 font-mono text-[11px] font-semibold"
                    style={{ borderColor: `${reg.track.accentColor}66`, color: reg.track.accentColor }}
                  >
                    {reg.track.title}
                  </span>
                </div>

                <div className="mt-4 text-sm text-slate-300">
                  Participation Mode:{" "}
                  <strong className="text-white">
                    {reg.participationType === "TEAM"
                      ? `Team — ${reg.teamNameSnapshot} (${reg.teamSize} members)`
                      : "Individual (Solo Hacker)"}
                  </strong>
                </div>

                {reg.team && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {reg.team.members.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-white">{m.fullName}</div>
                          <div className="text-slate-400">{m.email}</div>
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] ${
                            m.isLeader
                              ? "bg-cyan-500/20 text-cyan-300"
                              : "bg-white/10 text-slate-300"
                          }`}
                        >
                          {m.isLeader ? "Leader" : m.roleLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Editable Permitted Profile Form */}
              <form onSubmit={handleSaveProfile} className="glass-panel rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold text-white">Update Profile Details</h2>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Email locked for integrity
                  </span>
                </div>

                {saveMsg && (
                  <div
                    className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-xs ${
                      saveMsg.ok
                        ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                        : "border-rose-400/40 bg-rose-500/10 text-rose-200"
                    }`}
                  >
                    {saveMsg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                    {saveMsg.text}
                  </div>
                )}

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Full Name</label>
                    <input className="cyber-input py-2.5" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Email (Read-Only)</label>
                    <input className="cyber-input py-2.5" value={data.participant?.email || ""} disabled />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Mobile Number</label>
                    <input className="cyber-input py-2.5" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">College / University</label>
                    <input className="cyber-input py-2.5" value={college} onChange={(e) => setCollege(e.target.value)} required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Department</label>
                    <input className="cyber-input py-2.5" value={department} onChange={(e) => setDepartment(e.target.value)} required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Year of Study</label>
                    <input className="cyber-input py-2.5" value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)} required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">City</label>
                    <input className="cyber-input py-2.5" value={city} onChange={(e) => setCity(e.target.value)} required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Country</label>
                    <input className="cyber-input py-2.5" value={country} onChange={(e) => setCountry(e.target.value)} required />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Changes
                </button>
              </form>
            </div>

            {/* RIGHT SIDEBAR: Announcements & Important Dates */}
            <div className="space-y-6 lg:col-span-4">
              <div className="glass-panel rounded-3xl p-6">
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-amber-400" />
                  <h2 className="font-display text-lg font-bold text-white">Announcements</h2>
                </div>
                <div className="mt-4 space-y-3">
                  {data.announcements.length === 0 ? (
                    <p className="text-xs text-slate-500">No announcements yet.</p>
                  ) : (
                    data.announcements.map((a) => (
                      <div key={a.id} className="rounded-2xl border border-white/10 bg-black/30 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                              a.priority === "URGENT"
                                ? "bg-rose-500/20 text-rose-300"
                                : a.priority === "IMPORTANT"
                                ? "bg-amber-500/20 text-amber-300"
                                : "bg-cyan-500/20 text-cyan-300"
                            }`}
                          >
                            {a.priority}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {new Date(a.createdAt).toLocaleDateString("en-IN")}
                          </span>
                        </div>
                        <h3 className="mt-2 font-display text-sm font-bold text-white">{a.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">{a.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-6">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-fuchsia-400" />
                  <h2 className="font-display text-lg font-bold text-white">Important Dates</h2>
                </div>
                <ul className="mt-4 space-y-3">
                  {data.timeline.map((t) => (
                    <li key={t.id} className="flex items-start gap-3 text-xs">
                      <Clock className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${t.isHighlight ? "text-cyan-400" : "text-slate-500"}`} />
                      <div>
                        <div className={`font-semibold ${t.isHighlight ? "text-cyan-200" : "text-white"}`}>
                          {t.title}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">{t.dateLabel}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
