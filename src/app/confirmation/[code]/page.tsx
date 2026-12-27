"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Printer, ArrowLeft, CheckCircle2, Clock, AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { formatCurrency, formatDateTime, formatShortDate, PAYMENT_STATUS_META } from "@/lib/format";

interface ConfirmationData {
  registration: {
    registrationCode: string;
    participationType: string;
    teamNameSnapshot: string | null;
    teamSize: number;
    totalFee: number;
    currency: string;
    status: string;
    createdAt: string;
    track: { title: string };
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
      members: Array<{ fullName: string; email: string; isLeader: boolean; roleLabel: string }>;
    } | null;
    payment: {
      status: string;
      amountExpected: number;
      amountPaid: number | null;
      utrNumber: string | null;
      submittedAt: string | null;
      verifiedAt: string | null;
    } | null;
  };
  paymentConfig: {
    eventName: string;
    editionLabel: string;
    venueName: string;
    venueCity: string;
    eventStartIso: string;
    eventEndIso: string;
    durationLabel: string;
    supportEmail: string;
  } | null;
}

export default function ConfirmationPassPage() {
  const params = useParams<{ code: string }>();
  const code = params?.code || "";
  const [data, setData] = useState<ConfirmationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/registrations/${encodeURIComponent(code)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Unable to load pass.");
        setData(json);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [code]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#04050a] text-cyan-300">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#04050a] px-4 text-center">
        <AlertCircle className="h-10 w-10 text-rose-400" />
        <p className="mt-3 text-sm text-slate-300">{error || "Confirmation unavailable."}</p>
        <Link href="/login" className="mt-5 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950">
          Sign In
        </Link>
      </div>
    );
  }

  const { registration, paymentConfig } = data;
  const pMeta = PAYMENT_STATUS_META[registration.payment?.status || "PENDING_PAYMENT"] || PAYMENT_STATUS_META.PENDING_PAYMENT!;
  const isApproved = registration.payment?.status === "PAYMENT_APPROVED" && registration.status === "CONFIRMED";
  if (!isApproved) return (
    <main className="mx-auto max-w-xl px-5 py-28 text-center">
      <h1 className="text-2xl font-bold">Entry pass unavailable</h1>
      <p className="my-4">Registration {registration.registrationCode} · {pMeta.label}</p>
      <p className="mb-6">Your pass will be available once the organizers verify payment and confirm your place.</p>
      <Link href="/dashboard" className="text-cyan-300">Return to dashboard</Link>
    </main>
  );

  return (
    <div className="min-h-screen bg-[#04050a] px-4 py-12">
      <div className="no-print mx-auto mb-6 flex max-w-3xl flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950"
        >
          <Printer className="h-4 w-4" /> Print / Save PDF Pass
        </button>
      </div>

      <article className="print-pass glass-panel-strong mx-auto max-w-3xl overflow-hidden rounded-[2rem]">
        {/* Top Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-gradient-to-r from-cyan-500/15 via-violet-500/15 to-fuchsia-500/15 p-8">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-cyan-300">
              {paymentConfig?.editionLabel || "OFFICIAL ARENA PASS"}
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold text-white">
              {paymentConfig?.eventName || "VISTARAX 2K26"}
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              {formatShortDate(paymentConfig?.eventStartIso)} – {formatShortDate(paymentConfig?.eventEndIso)} •{" "}
              {paymentConfig?.venueName} ({paymentConfig?.venueCity})
            </p>
          </div>
          <div className="rounded-2xl border border-cyan-400/40 bg-black/40 px-5 py-3 text-right">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
              Registration ID
            </div>
            <div className="mt-0.5 font-mono text-xl font-bold tracking-wider text-cyan-300">
              {registration.registrationCode}
            </div>
          </div>
        </div>

        {/* Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-8 py-4">
          <div className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold ${pMeta.bgClass} ${pMeta.colorClass}`}>
            {isApproved ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
            {pMeta.label}
          </div>
          <span className="font-mono text-xs text-slate-400">
            Issued: {formatDateTime(registration.createdAt)}
          </span>
        </div>

        {/* Details */}
        <div className="grid gap-6 p-8 sm:grid-cols-2">
          <div>
            <h2 className="font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-400">
              Participant Details
            </h2>
            <p className="mt-2 font-display text-xl font-bold text-white">
              {registration.participant.fullName}
            </p>
            <p className="mt-1 text-sm text-slate-300">{registration.participant.email}</p>
            <p className="text-sm text-slate-300">{registration.participant.mobile}</p>
            <p className="mt-2 text-xs text-slate-400">
              {registration.participant.college} • {registration.participant.department} (
              {registration.participant.yearOfStudy})
            </p>
            <p className="text-xs text-slate-400">
              {registration.participant.city}, {registration.participant.country}
            </p>
          </div>

          <div>
            <h2 className="font-mono text-[10px] uppercase tracking-[0.22em] text-violet-400">
              Track & Payment Summary
            </h2>
            <p className="mt-2 font-display text-xl font-bold text-white">
              {registration.track.title}
            </p>
            <p className="mt-1 text-sm text-slate-300">
              {registration.participationType === "TEAM"
                ? `Team: ${registration.teamNameSnapshot} (${registration.teamSize} Members)`
                : "Individual Participation"}
            </p>
            <div className="mt-3 space-y-1 rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Registration Fee</span>
                <span className="font-mono font-bold text-white">
                  {formatCurrency(registration.payment?.amountExpected ?? registration.totalFee, registration.currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">UTR / Ref</span>
                <span className="font-mono text-cyan-300">
                  {registration.payment?.utrNumber || "Not submitted yet"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Registration Status</span>
                <span className="font-mono text-white">{registration.status}</span>
              </div>
            </div>
          </div>
        </div>

        {registration.team && (
          <div className="border-t border-white/10 px-8 py-5">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.22em] text-fuchsia-300">
              Squad Roster ({registration.team.name})
            </h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {registration.team.members.map((m, i) => (
                <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs">
                  <div className="font-semibold text-white">
                    {m.fullName} {m.isLeader ? "(Lead)" : ""}
                  </div>
                  <div className="text-slate-400">{m.email} • {m.roleLabel}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/30 px-8 py-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Present this pass + valid photo ID at venue check-in.
          </span>
          <span>Support: {paymentConfig?.supportEmail}</span>
        </div>
      </article>
    </div>
  );
}
