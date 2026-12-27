"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Copy,
  Check,
  Download,
  UploadCloud,
  ShieldAlert,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  ArrowRight,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { formatCurrency, PAYMENT_STATUS_META } from "@/lib/format";
import { Navbar } from "./ui/Navbar";

interface RegistrationResponse {
  registration: {
    id: string;
    registrationCode: string;
    participationType: string;
    teamNameSnapshot: string | null;
    teamSize: number;
    totalFee: number;
    currency: string;
    status: string;
    track: { id: string; title: string; accentColor: string };
    participant: { fullName: string; email: string; college: string };
    team: { name: string; members: Array<{ fullName: string; email: string; isLeader: boolean }> } | null;
    payment: {
      id: string;
      amountExpected: number;
      amountPaid: number | null;
      currency: string;
      utrNumber: string | null;
      status: string;
      rejectionReason: string | null;
      proofs: Array<{ id: string; originalFilename: string; uploadedAt: string }>;
    } | null;
  };
  paymentConfig: {
    eventName: string;
    upiId: string | null;
    upiAccountName: string | null;
    hasOfficialQr: boolean;
    qrIntegrityVerified?: boolean;
    officialQrUpdatedAt: string | null;
    paymentInstructions: string;
    supportEmail: string;
    supportPhone: string;
  } | null;
}

export function PaymentPortal({ code }: { code: string }) {
  const [payload, setPayload] = useState<RegistrationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Payment proof form
  const [utrNumber, setUtrNumber] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(15 * 60);

  async function loadData() {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/registrations/${encodeURIComponent(code)}`);
      if (res.status === 401) {
        setLoadError("Please sign in to access this payment portal.");
        setLoading(false);
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setLoadError(json.error || "Unable to load registration.");
        setLoading(false);
        return;
      }
      setPayload(json);
      setAmountPaid(String(json.registration.payment?.amountExpected ?? json.registration.totalFee));
      if (json.registration.payment?.utrNumber && json.registration.payment.status !== "PAYMENT_REJECTED") {
        setUtrNumber(json.registration.payment.utrNumber);
      }
    } catch {
      setLoadError("Network error while loading payment details.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    const timer = setInterval(() => {
      setSessionSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function handleCopy(text: string, type: "upi" | "id") {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "upi") {
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 1800);
      } else {
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 1800);
      }
    } catch {
      // Fallback ignored
    }
  }

  async function handleSubmitProof(e: React.FormEvent) {
    e.preventDefault();
    if (!payload) return;
    setSubmitError(null);
    if (!file) {
      setSubmitError("Please upload your payment screenshot or transaction receipt.");
      return;
    }
    if (utrNumber.trim().length < 10) {
      setSubmitError("Enter a valid UPI Transaction ID / UTR number (10–24 characters).");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("registrationCode", payload.registration.registrationCode);
      fd.append("utrNumber", utrNumber.trim());
      fd.append("amountPaid", amountPaid.trim());
      fd.append("screenshot", file);

      const res = await fetch("/api/payments/submit", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error || "Unable to submit payment details.");
        setSubmitting(false);
        return;
      }
      setSubmittedMsg(json.message);
      await loadData();
    } catch {
      setSubmitError("Network error while uploading proof. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const mm = String(Math.floor(sessionSeconds / 60)).padStart(2, "0");
  const ss = String(sessionSeconds % 60).padStart(2, "0");

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#04050a] text-cyan-300">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (loadError || !payload) {
    return (
      <div className="min-h-screen bg-[#04050a]">
        <Navbar />
        <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4 text-center">
          <div className="glass-panel-strong rounded-3xl p-8">
            <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
            <h1 className="mt-4 font-display text-2xl font-bold text-white">Access Unavailable</h1>
            <p className="mt-2 text-sm text-slate-300">{loadError || "Registration not found."}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/login"
                className="rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 py-2.5 text-sm font-bold text-slate-950"
              >
                Sign In
              </Link>
              <Link href="/" className="rounded-xl border border-white/15 px-5 py-2.5 text-sm text-white">
                Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { registration, paymentConfig } = payload;
  const payment = registration.payment;
  const statusMeta =
    PAYMENT_STATUS_META[payment?.status || "PENDING_PAYMENT"] || PAYMENT_STATUS_META.PENDING_PAYMENT!;
  const qrSrc = `/api/settings/qr?t=${encodeURIComponent(paymentConfig?.officialQrUpdatedAt || "1")}`;
  const isApproved = payment?.status === "PAYMENT_APPROVED";
  const showUploadForm = !isApproved && !submittedMsg;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#04050a] pb-20">
      <div className="cyber-grid pointer-events-none fixed inset-0 opacity-35" />
      <Navbar eventName={paymentConfig?.eventName || "VISTARAX 2K26"} />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-28 sm:px-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-400">
              Official QR Payment Portal
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              Complete Payment & Verification
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleCopy(registration.registrationCode, "id")}
              className="glass-panel inline-flex items-center gap-2 rounded-xl px-4 py-2 font-mono text-xs text-cyan-300"
            >
              ID: <strong className="text-white">{registration.registrationCode}</strong>
              {copiedId ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            <div className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${statusMeta.bgClass} ${statusMeta.colorClass}`}>
              <span className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
              {statusMeta.label}
            </div>
          </div>
        </div>

        {/* Exact required post-submission confirmation banner */}
        {submittedMsg && (
          <div className="mt-6 rounded-3xl border border-emerald-400/40 bg-emerald-500/10 p-6 sm:p-8">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="mt-1 h-8 w-8 shrink-0 text-emerald-400" />
                <div>
                  <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                    {submittedMsg}
                  </h2>
                  <p className="mt-1 text-sm text-emerald-100/80">
                    Registration ID: <strong className="font-mono text-white">{registration.registrationCode}</strong>. Uploading a receipt does not automatically approve payment — an organizer will manually verify your UTR shortly.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2.5">
                <Link
                  href={`/confirmation/${encodeURIComponent(registration.registrationCode)}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/15"
                >
                  <FileText className="h-4 w-4" /> Confirmation Pass
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950"
                >
                  Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Rejection Alert if previously rejected */}
        {payment?.status === "PAYMENT_REJECTED" && payment.rejectionReason && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/10 p-5 text-sm text-rose-200">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <strong className="text-white">Previous payment proof was rejected:</strong>{" "}
              {payment.rejectionReason}. Please re-verify and submit a valid screenshot & UTR below.
            </div>
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* LEFT: Official QR & UPI Instructions */}
          <div className="space-y-6 lg:col-span-5">
            <div className="glass-panel-strong rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
                  Amount Payable
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1 font-mono text-[11px] text-amber-300">
                  <Clock className="h-3.5 w-3.5" /> Session {mm}:{ss}
                </span>
              </div>
              <div className="mt-2 font-display text-4xl font-bold text-white">
                {formatCurrency(payment?.amountExpected ?? registration.totalFee, registration.currency)}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {registration.participationType === "TEAM"
                  ? `Team ${registration.teamNameSnapshot} (${registration.teamSize} members)`
                  : "Individual Registration"}{" "}
                • {registration.track.title}
              </p>

              {/* Official QR Display — NEVER shows a fake scannable QR */}
              <div className="mt-6 rounded-2xl border border-white/10 bg-[#060914] p-5 text-center">
                {paymentConfig?.hasOfficialQr ? (
                  <>
                    <div className="mx-auto inline-block overflow-hidden rounded-2xl bg-white p-3 shadow-lg">
                      <img
                        src={qrSrc}
                        alt="Official Event UPI Payment QR Code"
                        className="h-56 w-56 object-contain"
                      />
                    </div>
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                      <ShieldCheck className="h-4 w-4" />
                      {paymentConfig.qrIntegrityVerified
                        ? "SHA-256 tamper-protected official UPI QR"
                        : "Official organizer-verified UPI QR code"}
                    </p>
                    <div className="mt-4 flex flex-col gap-2">
                      {paymentConfig.upiId && /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,40}$/.test(paymentConfig.upiId) && (
                        <a
                          href={`upi://pay?pa=${encodeURIComponent(paymentConfig.upiId)}&pn=${encodeURIComponent((paymentConfig.upiAccountName || paymentConfig.eventName).slice(0, 50))}&am=${Math.max(1, Math.round(payment?.amountExpected ?? registration.totalFee)).toFixed(2)}&cu=INR&tn=${encodeURIComponent(registration.registrationCode)}`}
                          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg sm:hidden"
                          style={{ background: "linear-gradient(115deg, var(--accent-1), var(--accent-2))" }}
                        >
                          Open in UPI App (GPay / PhonePe)
                        </a>
                      )}
                      <a
                        href="/api/settings/qr?download=1"
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-cyan-300 hover:bg-cyan-500/20"
                      >
                        <Download className="h-4 w-4" /> Download QR Code
                      </a>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/10 text-amber-300">
                      <ShieldAlert className="h-8 w-8" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-white">
                      Official QR Code Not Yet Uploaded
                    </h3>
                    <p className="mt-2 max-w-xs text-xs leading-relaxed text-amber-200/85">
                      For participant safety, we never display fake or placeholder payment QR codes. The event administrator must upload the real official UPI QR code inside{" "}
                      <strong className="text-white">Admin Dashboard → Event Settings</strong> before payments can be scanned.
                    </p>
                  </div>
                )}

                {/* Official UPI ID */}
                <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-left">
                  <div className="min-w-0">
                    <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">
                      Official UPI ID
                    </div>
                    <div className="truncate font-mono text-xs font-semibold text-white">
                      {paymentConfig?.upiId || "Not configured by organizer yet"}
                    </div>
                    {paymentConfig?.upiAccountName && (
                      <div className="text-[10px] text-slate-400">{paymentConfig.upiAccountName}</div>
                    )}
                  </div>
                  {paymentConfig?.upiId && (
                    <button
                      type="button"
                      onClick={() => handleCopy(paymentConfig.upiId!, "upi")}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 hover:bg-white/10"
                    >
                      {copiedUpi ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedUpi ? "Copied" : "Copy UPI ID"}
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-5 space-y-2 text-xs leading-relaxed text-slate-300">
                <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">
                  Payment Instructions
                </h4>
                <p>{paymentConfig?.paymentInstructions}</p>
              </div>
            </div>
          </div>

          {/* RIGHT: Upload Proof Form & Status */}
          <div className="lg:col-span-7">
            <div className="glass-panel-strong rounded-3xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {isApproved ? "Payment Verified & Confirmed" : "Submit Payment Proof"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {statusMeta.description}
                  </p>
                </div>
                <ShieldCheck className={`h-7 w-7 ${isApproved ? "text-emerald-400" : "text-cyan-400"}`} />
              </div>

              {isApproved ? (
                <div className="mt-6 space-y-5">
                  <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-6 text-center">
                    <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
                    <h3 className="mt-3 font-display text-2xl font-bold text-white">
                      You&apos;re Officially In!
                    </h3>
                    <p className="mt-1 text-sm text-emerald-100/80">
                      UTR <strong className="font-mono">{payment?.utrNumber}</strong> has been verified by our organizing team.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-3">
                    <Link
                      href={`/confirmation/${encodeURIComponent(registration.registrationCode)}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3 text-sm font-bold text-slate-950"
                    >
                      <FileText className="h-4 w-4" /> View & Download Confirmation Pass
                    </Link>
                    <Link
                      href="/dashboard"
                      className="rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white"
                    >
                      Open Participant Dashboard
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {showUploadForm ? (
                    <form onSubmit={handleSubmitProof} className="mt-6 space-y-5">
                      {submitError && (
                        <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                          <span>{submitError}</span>
                        </div>
                      )}

                      {/* Dropzone */}
                      <div>
                        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                          1. Upload Payment Screenshot / Receipt (PNG, JPG, WebP • Max 5 MB) *
                        </label>
                        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cyan-400/30 bg-white/[0.02] p-6 text-center transition-colors hover:border-cyan-400/60 hover:bg-cyan-500/[0.04]">
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                          />
                          {previewUrl ? (
                            <div className="space-y-3">
                              <img
                                src={previewUrl}
                                alt="Selected payment proof preview"
                                className="mx-auto max-h-52 rounded-xl border border-white/15 object-contain"
                              />
                              <p className="text-xs text-cyan-300">{file?.name} — Click to replace</p>
                            </div>
                          ) : (
                            <>
                              <UploadCloud className="h-9 w-9 text-cyan-400" />
                              <span className="mt-2 text-sm font-semibold text-white">
                                Click to choose screenshot or drop receipt here
                              </span>
                              <span className="mt-1 text-xs text-slate-400">
                                Stored privately & accessible only to you and event administrators.
                              </span>
                            </>
                          )}
                        </label>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                            2. UPI Transaction ID / UTR Number *
                          </label>
                          <input
                            className="cyber-input font-mono uppercase"
                            placeholder="e.g., 432198765432"
                            value={utrNumber}
                            onChange={(e) => setUtrNumber(e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                            3. Confirm Paid Amount ({registration.currency}) *
                          </label>
                          <input
                            type="number"
                            className="cyber-input font-mono"
                            value={amountPaid}
                            onChange={(e) => setAmountPaid(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                        <strong>Manual Verification Policy:</strong> Submitting your screenshot sets your status to{" "}
                        <em>Payment Submitted</em>. Our team manually verifies every UTR against bank statements before marking it approved.
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-violet-500 to-cyan-400 px-6 py-4 font-display text-sm font-bold uppercase tracking-[0.14em] text-slate-950 shadow-[0_0_28px_-6px_rgba(0,240,255,0.65)] disabled:opacity-60"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Uploading Proof Securely...
                          </>
                        ) : (
                          <>
                            Submit Payment Details <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </form>
                  ) : null}

                  {/* Existing Proofs List */}
                  {payment?.proofs && payment.proofs.length > 0 && (
                    <div className="mt-6 border-t border-white/10 pt-5">
                      <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">
                        Uploaded Payment Proofs ({payment.proofs.length})
                      </h3>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {payment.proofs.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
                          >
                            <img
                              src={`/api/payments/proof/${p.id}`}
                              alt={p.originalFilename}
                              className="h-14 w-14 rounded-lg border border-white/10 object-cover"
                            />
                            <div className="min-w-0 text-xs">
                              <div className="truncate font-medium text-white">{p.originalFilename}</div>
                              <div className="mt-0.5 text-slate-400">
                                {new Date(p.uploadedAt).toLocaleString("en-IN")}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-400">
                <span>Need help? {paymentConfig?.supportEmail}</span>
                <div className="flex gap-4">
                  <Link href={`/confirmation/${encodeURIComponent(registration.registrationCode)}`} className="text-cyan-300 hover:underline">
                    View Summary Pass
                  </Link>
                  <Link href="/dashboard" className="text-violet-300 hover:underline">
                    Go to Dashboard
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
