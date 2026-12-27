"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
} from "recharts";
import {
  LayoutDashboard,
  Users,
  Layers,
  Trophy,
  Building2,
  Bell,
  Settings,
  Download,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  LogOut,
  X,
  Loader2,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { BrandLogo } from "../ui/BrandLogo";
import { formatCurrency, formatDateTime, PAYMENT_STATUS_META, REGISTRATION_STATUS_META } from "@/lib/format";
import { TracksManager, PrizesManager, SponsorsManager, AnnouncementsManager } from "./AdminCatalogTabs";
import { AdminSettingsTab } from "./AdminSettingsTab";

type TabKey = "overview" | "registrations" | "tracks" | "prizes" | "sponsors" | "announcements" | "settings";

interface OverviewData {
  kpis: {
    totalRegistrations: number;
    totalParticipantsHeadcount: number;
    individualCount: number;
    teamCount: number;
    verifiedRevenue: number;
    pendingVerificationAmount: number;
    pendingReviewCount: number;
    approvedCount: number;
    rejectedCount: number;
    pendingPaymentCount: number;
  };
  charts: {
    byTrack: Array<{ name: string; count: number; color: string }>;
    byPaymentStatus: Array<{ key: string; name: string; value: number; color: string }>;
    dailyTrend: Array<{ date: string; count: number }>;
  };
  auditLogs: Array<{
    id: string;
    action: string;
    targetType: string;
    targetId: string;
    details: string | null;
    createdAt: string;
    actor: { fullName: string };
  }>;
}

interface AdminReg {
  id: string;
  registrationCode: string;
  participationType: string;
  teamNameSnapshot: string | null;
  teamSize: number;
  totalFee: number;
  currency: string;
  status: string;
  createdAt: string;
  track: { id: string; title: string; accentColor: string };
  participant: {
    fullName: string;
    email: string;
    mobile: string;
    college: string;
    department: string;
    yearOfStudy: string;
    city: string;
    country: string;
  };
  team: {
    name: string;
    members: Array<{ id: string; fullName: string; email: string; isLeader: boolean; roleLabel: string }>;
  } | null;
  payment: {
    id: string;
    amountExpected: number;
    updatedAt: string;
    amountPaid: number | null;
    utrNumber: string | null;
    status: string;
    rejectionReason: string | null;
    adminNotes: string | null;
    proofs: Array<{ id: string; originalFilename: string; uploadedAt: string }>;
    verifiedBy: { fullName: string } | null;
  } | null;
}

export function AdminDashboard({ adminName }: { adminName: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [registrations, setRegistrations] = useState<AdminReg[]>([]);
  const [colleges, setColleges] = useState<string[]>([]);
  const [tracksList, setTracksList] = useState<Array<{ id: string; title: string }>>([]);

  // Filters
  const [q, setQ] = useState("");
  const [trackFilter, setTrackFilter] = useState("ALL");
  const [collegeFilter, setCollegeFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [payFilter, setPayFilter] = useState("ALL");
  const [loadingRegs, setLoadingRegs] = useState(false);

  // Selected drawer
  const [selected, setSelected] = useState<AdminReg | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [bankUtr, setBankUtr] = useState("");
  const [bankAmount, setBankAmount] = useState("");
  const reviewOpen = !!selected?.payment && ["PAYMENT_SUBMITTED", "VERIFICATION_IN_PROGRESS"].includes(selected.payment.status);
  const [reviewing, setReviewing] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function loadOverview() {
    const res = await fetch("/api/admin/overview");
    if (res.status === 401 || res.status === 403) {
      router.replace("/login");
      return;
    }
    const json = await res.json();
    setOverview(json);
  }

  async function loadTracksFilter() {
    const res = await fetch("/api/admin/tracks");
    if (res.ok) {
      const json = await res.json();
      setTracksList((json.tracks || []).map((t: { id: string; title: string }) => ({ id: t.id, title: t.title })));
    }
  }

  async function loadRegistrations() {
    setLoadingRegs(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (trackFilter !== "ALL") params.set("trackId", trackFilter);
    if (collegeFilter !== "ALL") params.set("college", collegeFilter);
    if (typeFilter !== "ALL") params.set("type", typeFilter);
    if (payFilter !== "ALL") params.set("paymentStatus", payFilter);

    const res = await fetch(`/api/admin/registrations?${params.toString()}`);
    if (res.ok) {
      const json = await res.json();
      setRegistrations(json.registrations || []);
      setColleges(json.colleges || []);
    }
    setLoadingRegs(false);
  }

  useEffect(() => {
    loadOverview();
    loadTracksFilter();
    loadRegistrations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      loadRegistrations();
    }, 220);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, trackFilter, collegeFilter, typeFilter, payFilter]);

  async function handleReview(action: "MARK_IN_PROGRESS" | "APPROVE" | "REJECT") {
    if (!selected) return;
    setReviewMsg(null);
    if (action === "REJECT" && rejectReason.trim().length < 3) {
      setReviewMsg({ ok: false, text: "Enter a rejection reason before rejecting this payment." });
      return;
    }
    setReviewing(true);
    try {
      const res = await fetch(`/api/admin/registrations/${selected.id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          rejectionReason: rejectReason,
          adminNotes,
          paymentVersion: selected.payment?.updatedAt,
          ...(action === "APPROVE" ? { bankUtr, bankAmount: Number(bankAmount) } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setReviewMsg({ ok: false, text: json.error || "Review failed." });
      } else {
        setSelected(json.registration);
        setReviewMsg({ ok: true, text: `Action saved: ${action.replaceAll("_", " ")}` });
        await Promise.all([loadRegistrations(), loadOverview()]);
      }
    } finally {
      setReviewing(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const tabs: Array<{ key: TabKey; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { key: "overview", label: "Overview", Icon: LayoutDashboard },
    { key: "registrations", label: "Registrations & Payments", Icon: Users },
    { key: "tracks", label: "Tracks", Icon: Layers },
    { key: "prizes", label: "Prizes", Icon: Trophy },
    { key: "sponsors", label: "Sponsors", Icon: Building2 },
    { key: "announcements", label: "Announcements", Icon: Bell },
    { key: "settings", label: "Event & QR Settings", Icon: Settings },
  ];

  return (
    <div className="relative min-h-screen bg-[#04050a] pb-20">
      <div className="cyber-grid pointer-events-none fixed inset-0 opacity-25" />

      {/* Top Admin Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050814]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <BrandLogo />
            <span className="hidden rounded-lg border border-violet-400/40 bg-violet-500/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300 sm:inline-flex">
              <ShieldCheck className="mr-1.5 h-3.5 w-3.5" /> Admin Command Center
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="hidden text-xs text-slate-400 md:inline">{adminName}</span>
            <Link
              href="/"
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/40"
            >
              View Live Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Tab Strip */}
        <div className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-4 pb-2.5 sm:px-6">
          {tabs.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                tab === key
                  ? "bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-bold"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1440px] px-4 pt-6 sm:px-6">
        {/* ================= OVERVIEW ================= */}
        {tab === "overview" && overview && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Registrations", value: overview.kpis.totalRegistrations, sub: `${overview.kpis.totalParticipantsHeadcount} total builders`, accent: "text-cyan-300" },
                { label: "Squads vs Solo", value: `${overview.kpis.teamCount} / ${overview.kpis.individualCount}`, sub: "Teams / Individuals", accent: "text-violet-300" },
                { label: "Awaiting Verification", value: overview.kpis.pendingReviewCount, sub: `${formatCurrency(overview.kpis.pendingVerificationAmount)} under review`, accent: "text-amber-300" },
                { label: "Verified Revenue", value: formatCurrency(overview.kpis.verifiedRevenue), sub: `${overview.kpis.approvedCount} approved payments`, accent: "text-emerald-300" },
              ].map((kpi) => (
                <div key={kpi.label} className="glass-panel rounded-2xl p-5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                    {kpi.label}
                  </div>
                  <div className={`mt-2 font-display text-3xl font-bold ${kpi.accent}`}>
                    {kpi.value}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">{kpi.sub}</div>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Track Distribution Bar Chart */}
              <div className="glass-panel rounded-3xl p-6 lg:col-span-2">
                <h2 className="font-display text-lg font-bold text-white">Registrations by Track</h2>
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.charts.byTrack} margin={{ bottom: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 10 }} angle={-18} textAnchor="end" interval={0} />
                      <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ background: "#090d18", border: "1px solid rgba(0,240,255,0.3)", borderRadius: 12 }}
                      />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                        {overview.charts.byTrack.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color || "#00F0FF"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Payment Status Pie Chart */}
              <div className="glass-panel rounded-3xl p-6">
                <h2 className="font-display text-lg font-bold text-white">Payment Status Breakdown</h2>
                <div className="mt-4 h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={overview.charts.byPaymentStatus.filter((x) => x.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {overview.charts.byPaymentStatus
                          .filter((x) => x.value > 0)
                          .map((entry) => (
                            <Cell key={entry.key} fill={entry.color} />
                          ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: "#090d18", border: "1px solid rgba(139,92,246,0.3)", borderRadius: 12 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                  {overview.charts.byPaymentStatus.map((s) => (
                    <div key={s.key} className="flex items-center gap-2 text-slate-300">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                      <span>{s.name}: <strong>{s.value}</strong></span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Trend */}
              <div className="glass-panel rounded-3xl p-6">
                <h2 className="font-display text-lg font-bold text-white">Registration Trend</h2>
                <div className="mt-4 h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overview.charts.dailyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: "#090d18", border: "1px solid rgba(0,240,255,0.3)", borderRadius: 12 }} />
                      <Area type="monotone" dataKey="count" stroke="#00F0FF" fill="rgba(0,240,255,0.2)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Audit Logs */}
              <div className="glass-panel rounded-3xl p-6">
                <h2 className="font-display text-lg font-bold text-white">Recent Organizer Audit Log</h2>
                <div className="mt-4 max-h-56 space-y-2.5 overflow-y-auto pr-1">
                  {overview.auditLogs.length === 0 ? (
                    <p className="text-xs text-slate-500">No organizer actions recorded yet.</p>
                  ) : (
                    overview.auditLogs.map((log) => (
                      <div key={log.id} className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold text-cyan-300">{log.action}</span>
                          <span className="text-[10px] text-slate-500">{formatDateTime(log.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-slate-300">{log.details || `${log.targetType}: ${log.targetId}`}</p>
                        <p className="mt-0.5 text-[10px] text-slate-500">by {log.actor.fullName}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= REGISTRATIONS & PAYMENTS ================= */}
        {tab === "registrations" && (
          <div className="space-y-5">
            <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex flex-1 flex-wrap items-center gap-2.5">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    className="cyber-input py-2 pl-9 text-xs"
                    placeholder="Search name, email, ID, team, college, UTR..."
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </div>
                <select className="cyber-input w-auto py-2 text-xs" value={trackFilter} onChange={(e) => setTrackFilter(e.target.value)}>
                  <option value="ALL" className="bg-[#090d18]">All Tracks</option>
                  {tracksList.map((t) => <option key={t.id} value={t.id} className="bg-[#090d18]">{t.title}</option>)}
                </select>
                <select className="cyber-input w-auto py-2 text-xs" value={collegeFilter} onChange={(e) => setCollegeFilter(e.target.value)}>
                  <option value="ALL" className="bg-[#090d18]">All Colleges</option>
                  {colleges.map((c) => <option key={c} value={c} className="bg-[#090d18]">{c}</option>)}
                </select>
                <select className="cyber-input w-auto py-2 text-xs" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                  <option value="ALL" className="bg-[#090d18]">All Types</option>
                  <option value="INDIVIDUAL" className="bg-[#090d18]">Individual</option>
                  <option value="TEAM" className="bg-[#090d18]">Team</option>
                </select>
                <select className="cyber-input w-auto py-2 text-xs" value={payFilter} onChange={(e) => setPayFilter(e.target.value)}>
                  <option value="ALL" className="bg-[#090d18]">All Payment States</option>
                  {Object.entries(PAYMENT_STATUS_META).map(([k, v]) => (
                    <option key={k} value={k} className="bg-[#090d18]">{v.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="/api/admin/export?format=csv"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20"
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </a>
                <a
                  href="/api/admin/export?format=xlsx"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <Download className="h-3.5 w-3.5" /> Excel (.xlsx)
                </a>
              </div>
            </div>

            <div className="glass-panel overflow-x-auto rounded-3xl">
              <table className="w-full min-w-[920px] text-left text-xs">
                <thead className="border-b border-white/10 bg-white/[0.03] font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3.5">Reg ID</th>
                    <th className="px-4 py-3.5">Participant / Team</th>
                    <th className="px-4 py-3.5">College</th>
                    <th className="px-4 py-3.5">Track</th>
                    <th className="px-4 py-3.5">Fee / UTR</th>
                    <th className="px-4 py-3.5">Payment Status</th>
                    <th className="px-4 py-3.5">Reg Status</th>
                    <th className="px-4 py-3.5 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {loadingRegs ? (
                    <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-400">Loading registrations...</td></tr>
                  ) : registrations.length === 0 ? (
                    <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-400">No registrations match your filters.</td></tr>
                  ) : (
                    registrations.map((r) => {
                      const pMeta = PAYMENT_STATUS_META[r.payment?.status || "PENDING_PAYMENT"] || PAYMENT_STATUS_META.PENDING_PAYMENT!;
                      const rMeta = REGISTRATION_STATUS_META[r.status] || REGISTRATION_STATUS_META.REGISTERED!;
                      return (
                        <tr key={r.id} className="transition-colors hover:bg-white/[0.03]">
                          <td className="px-4 py-3 font-mono font-bold text-cyan-300">{r.registrationCode}</td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-white">{r.participant.fullName}</div>
                            <div className="text-[11px] text-slate-400">
                              {r.participationType === "TEAM" ? `Team: ${r.teamNameSnapshot} (${r.teamSize})` : "Individual"} • {r.participant.email}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-300">{r.participant.college}</td>
                          <td className="px-4 py-3 font-medium text-white">{r.track.title}</td>
                          <td className="px-4 py-3">
                            <div className="font-mono font-bold text-white">{formatCurrency(r.totalFee, r.currency)}</div>
                            <div className="font-mono text-[10px] text-slate-400">{r.payment?.utrNumber || "No UTR"}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${pMeta.bgClass} ${pMeta.colorClass}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${pMeta.dotClass}`} />
                              {pMeta.label}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${rMeta.className}`}>
                              {rMeta.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelected(r);
                                setRejectReason(r.payment?.rejectionReason || "");
                                setAdminNotes(r.payment?.adminNotes || "");
                                setBankUtr(""); setBankAmount("");
                                setReviewMsg(null);
                              }}
                              className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 font-semibold text-cyan-300 hover:bg-cyan-500/20"
                            >
                              Inspect / Verify
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "tracks" && <TracksManager onChanged={() => { loadTracksFilter(); loadOverview(); }} />}
        {tab === "prizes" && <PrizesManager />}
        {tab === "sponsors" && <SponsorsManager />}
        {tab === "announcements" && <AnnouncementsManager />}
        {tab === "settings" && <AdminSettingsTab />}
      </main>

      {/* Slide-over Verification Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
          <div className="h-full w-full max-w-xl overflow-y-auto border-l border-cyan-400/25 bg-[#070b16] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <div className="font-mono text-xs text-cyan-400">{selected.registrationCode}</div>
                <h2 className="font-display text-2xl font-bold text-white">{selected.participant.fullName}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded-xl border border-white/15 p-2 text-slate-300 hover:text-white" aria-label="Close drawer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-xs">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-violet-300">Participant Profile</div>
                <p className="text-slate-200">{selected.participant.email} • {selected.participant.mobile}</p>
                <p className="text-slate-300">{selected.participant.college} — {selected.participant.department} ({selected.participant.yearOfStudy})</p>
                <p className="text-slate-400">{selected.participant.city}, {selected.participant.country}</p>
                <p className="pt-1 font-semibold text-cyan-300">Track: {selected.track.title}</p>
              </div>

              {selected.team && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-fuchsia-300">
                    Team: {selected.team.name} ({selected.teamSize} members)
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {selected.team.members.map((m) => (
                      <li key={m.id} className="flex justify-between text-slate-300">
                        <span>{m.fullName} ({m.email})</span>
                        <span className="text-slate-500">{m.isLeader ? "Lead" : m.roleLabel}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Payment Proof Inspection */}
              <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/[0.04] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                    Payment Verification
                  </span>
                  <span className="font-mono text-sm font-bold text-white">
                    {formatCurrency(selected.payment?.amountExpected ?? selected.totalFee, selected.currency)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-300">
                  <div>UTR: <strong className="font-mono text-white">{selected.payment?.utrNumber || "—"}</strong></div>
                  <div>Reported amount: <strong className="font-mono text-white">{selected.payment?.amountPaid ?? "—"}</strong></div>
                </div>

                {selected.payment?.proofs && selected.payment.proofs.length > 0 ? (
                  <div className="space-y-2">
                    {selected.payment.proofs.map((proof) => (
                      <div key={proof.id} className="overflow-hidden rounded-xl border border-white/15 bg-black/50">
                        <img
                          src={`/api/payments/proof/${proof.id}`}
                          alt={`Payment screenshot ${proof.originalFilename}`}
                          className="max-h-80 w-full object-contain"
                        />
                        <div className="flex items-center justify-between px-3 py-2 text-[11px] text-slate-400">
                          <span className="truncate">{proof.originalFilename}</span>
                          <a href={`/api/payments/proof/${proof.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-cyan-300 hover:underline">
                            Full View <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-amber-200">
                    No payment screenshot uploaded yet.
                  </div>
                )}

                {reviewMsg && (
                  <div className={`flex items-center gap-2 rounded-xl border p-3 ${reviewMsg.ok ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200" : "border-rose-400/40 bg-rose-500/10 text-rose-200"}`}>
                    {reviewMsg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                    {reviewMsg.text}
                  </div>
                )}

                <div>
                  <p className="mb-2 text-xs text-amber-200">Before approval, check the credited payment in the receiving account. Enter the reference and amount from the bank record. A screenshot alone cannot confirm payment.</p>
                  <input aria-label="Credited UPI reference" placeholder="Bank UTR" className="cyber-input py-2 text-xs" disabled={!reviewOpen} value={bankUtr} onChange={e => setBankUtr(e.target.value)} />
                  <input aria-label="Credited amount" placeholder="Amount credited (INR)" type="number" min="1" className="cyber-input mt-2 py-2 text-xs" disabled={!reviewOpen} value={bankAmount} onChange={e => setBankAmount(e.target.value)} />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Admin Internal Notes</label>
                  <input className="cyber-input py-2 text-xs" placeholder="Optional bank ref / reconciliation note" value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-rose-300">Rejection Reason (required if rejecting)</label>
                  <textarea className="cyber-input py-2 text-xs" rows={2} placeholder="e.g., UTR not found in statement / blurred screenshot / amount mismatch" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2">
                  <button
                    type="button"
                    disabled={reviewing || !reviewOpen}
                    onClick={() => handleReview("MARK_IN_PROGRESS")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/15 py-2.5 font-bold text-violet-200 hover:bg-violet-500/25 disabled:opacity-50"
                  >
                    <Clock className="h-3.5 w-3.5" /> In Progress
                  </button>
                  <button
                    type="button"
                    disabled={reviewing || !reviewOpen || !bankUtr || !bankAmount}
                    onClick={() => handleReview("APPROVE")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {reviewing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />} Approve
                  </button>
                  <button
                    type="button"
                    disabled={reviewing || !reviewOpen}
                    onClick={() => handleReview("REJECT")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/50 bg-rose-500/20 py-2.5 font-bold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
