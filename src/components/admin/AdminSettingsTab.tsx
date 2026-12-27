"use client";

import { useEffect, useState } from "react";
import { Save, UploadCloud, Trash2, Loader2, CheckCircle2, AlertCircle, QrCode, FileSpreadsheet, RefreshCw } from "lucide-react";

interface AdminSettings {
  eventName: string;
  editionLabel: string;
  tagline: string;
  heroSubtitle: string;
  eventStartIso: string;
  eventEndIso: string;
  registrationDeadlineIso: string;
  venueName: string;
  venueCity: string;
  venueAddress: string;
  durationLabel: string;
  formatLabel: string;
  isRegistrationOpen: boolean;
  feeMode: "FLAT_TEAM" | "PER_PERSON";
  individualFee: number;
  teamFeeFlat: number;
  teamFeePerMember: number;
  minTeamSize: number;
  maxTeamSize: number;
  currency: string;
  upiId: string | null;
  upiAccountName: string | null;
  hasOfficialQr: boolean;
  officialQrUpdatedAt: string | null;
  paymentInstructions: string;
  supportEmail: string;
  supportPhone: string;
  organizationName: string;
  aboutVision: string;
  aboutMission: string;
  aboutWhoCanJoin: string;
  statsPrizePool: string;
  statsBuildersTarget: string;
  statsMentorsCount: string;
  statsCollegesCount: string;
  isPlaceholderNoticeOn: boolean;
}

export function AdminSettingsTab() {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [sheetsStatus, setSheetsStatus] = useState<{ configured: boolean; mode: string; lastSyncAt: string | null; spreadsheetId?: string | null } | null>(null);
  const [syncingSheets, setSyncingSheets] = useState(false);

  async function load() {
    setLoading(true);
    const [res, sRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/admin/sheets/status"),
    ]);
    const json = await res.json();
    setSettings(json.settings);
    if (sRes.ok) {
      setSheetsStatus(await sRes.json());
    }
    setLoading(false);
  }

  async function handleSyncSheets() {
    setSyncingSheets(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/sheets/sync", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.synced) {
        setMsg({ ok: false, text: json.message || json.error || "Google Sheets sync failed." });
      } else {
        setMsg({ ok: true, text: json.message });
        await load();
      }
    } finally {
      setSyncingSheets(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settings,
          individualFee: Number(settings.individualFee),
          teamFeeFlat: Number(settings.teamFeeFlat),
          teamFeePerMember: Number(settings.teamFeePerMember),
          minTeamSize: Number(settings.minTeamSize),
          maxTeamSize: Number(settings.maxTeamSize),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMsg({ ok: false, text: json.error || "Failed to update settings." });
      } else {
        setSettings(json.settings);
        setMsg({ ok: true, text: "Event settings saved and live across the entire platform!" });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadQr(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingQr(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("qrImage", file);
      const res = await fetch("/api/admin/settings/qr", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setMsg({ ok: false, text: json.error || "Failed to upload QR image." });
      } else {
        setMsg({ ok: true, text: "Official UPI QR code uploaded and active on the Payment Portal!" });
        await load();
      }
    } finally {
      setUploadingQr(false);
      e.target.value = "";
    }
  }

  async function handleRemoveQr() {
    setMsg(null);
    const res = await fetch("/api/admin/settings/qr", { method: "DELETE" });
    if (res.ok) {
      setMsg({ ok: true, text: "Official QR code removed." });
      await load();
    }
  }

  if (loading || !settings) {
    return <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />;
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className={`flex items-center gap-2 rounded-2xl border p-4 text-sm ${msg.ok ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200" : "border-rose-400/40 bg-rose-500/10 text-rose-200"}`}>
          {msg.ok ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          {msg.text}
        </div>
      )}

      {/* Google Sheets Backend Sync Card */}
      <div className="glass-panel-strong rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white">
                Google Sheets Live Backend Sync
              </h3>
              <p className="text-xs text-slate-400">
                Status:{" "}
                <strong className={sheetsStatus?.configured ? "text-emerald-300" : "text-amber-300"}>
                  {sheetsStatus?.configured ? `Connected (${sheetsStatus.mode})` : "Sheet linked — awaiting webhook/API credentials"}
                </strong>
                {sheetsStatus?.lastSyncAt
                  ? ` • Last sync: ${new Date(sheetsStatus.lastSyncAt).toLocaleString("en-IN")}`
                  : " • Deploy google-sheets/Code.gs as Web App & paste URL into .env"}
              </p>
              {sheetsStatus?.spreadsheetId && (
                <a
                  href={`https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetsStatus.spreadsheetId)}/edit`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block font-mono text-[11px] text-cyan-300 underline hover:text-white"
                >
                  Open Linked Google Sheet ↗
                </a>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={syncingSheets}
            onClick={handleSyncSheets}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            {syncingSheets ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Sync All To Google Sheets
          </button>
        </div>
      </div>

      {/* Official UPI QR Upload Card */}
      <div className="glass-panel-strong rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
              <QrCode className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white">
                Official Event UPI QR Code
              </h3>
              <p className="text-xs text-slate-400">
                Upload your organization&apos;s real UPI payment QR image (PNG/JPG/WebP, max 3 MB). We never generate fake placeholder QR codes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950">
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleUploadQr} />
              {uploadingQr ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              {settings.hasOfficialQr ? "Replace Official QR" : "Upload Official QR"}
            </label>
            {settings.hasOfficialQr && (
              <button
                type="button"
                onClick={handleRemoveQr}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-6">
          {settings.hasOfficialQr ? (
            <div className="rounded-2xl bg-white p-2.5 shadow-lg">
              <img
                src={`/api/settings/qr?t=${encodeURIComponent(settings.officialQrUpdatedAt || "1")}`}
                alt="Configured Official UPI QR"
                className="h-36 w-36 object-contain"
              />
            </div>
          ) : (
            <div className="flex h-36 w-36 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-400/40 bg-amber-500/5 p-3 text-center text-[11px] text-amber-200">
              No Official QR Uploaded Yet
            </div>
          )}

          <div className="min-w-[260px] flex-1 space-y-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Official UPI ID</label>
              <input
                className="cyber-input py-2 font-mono text-sm"
                placeholder="organizer@upi"
                value={settings.upiId || ""}
                onChange={(e) => setSettings({ ...settings, upiId: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Account / Payee Name</label>
              <input
                className="cyber-input py-2 text-sm"
                placeholder="e.g., AetherHack Organizing Trust"
                value={settings.upiAccountName || ""}
                onChange={(e) => setSettings({ ...settings, upiAccountName: e.target.value })}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Settings Form */}
      <form onSubmit={handleSave} className="glass-panel space-y-6 rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <h3 className="font-display text-xl font-bold text-white">Event Configuration & Controls</h3>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-xs font-semibold text-white">
              <input
                type="checkbox"
                checked={settings.isRegistrationOpen}
                onChange={(e) => setSettings({ ...settings, isRegistrationOpen: e.target.checked })}
                className="h-4 w-4 accent-emerald-400"
              />
              Registrations Open
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-3.5 py-2 text-xs font-semibold text-amber-200">
              <input
                type="checkbox"
                checked={settings.isPlaceholderNoticeOn}
                onChange={(e) => setSettings({ ...settings, isPlaceholderNoticeOn: e.target.checked })}
                className="h-4 w-4 accent-amber-400"
              />
              Show Placeholder Notice
            </label>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Event Name</label>
            <input className="cyber-input py-2 text-sm" value={settings.eventName} onChange={(e) => setSettings({ ...settings, eventName: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Edition Badge</label>
            <input className="cyber-input py-2 text-sm" value={settings.editionLabel} onChange={(e) => setSettings({ ...settings, editionLabel: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Hero Tagline</label>
            <input className="cyber-input py-2 text-sm" value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs text-slate-400">Hero Subtitle</label>
            <textarea className="cyber-input py-2 text-sm" rows={2} value={settings.heroSubtitle} onChange={(e) => setSettings({ ...settings, heroSubtitle: e.target.value })} />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Start Date (ISO)</label>
            <input className="cyber-input py-2 font-mono text-xs" value={settings.eventStartIso} onChange={(e) => setSettings({ ...settings, eventStartIso: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">End Date (ISO)</label>
            <input className="cyber-input py-2 font-mono text-xs" value={settings.eventEndIso} onChange={(e) => setSettings({ ...settings, eventEndIso: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Duration Label</label>
            <input className="cyber-input py-2 text-sm" value={settings.durationLabel} onChange={(e) => setSettings({ ...settings, durationLabel: e.target.value })} />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Venue Name</label>
            <input className="cyber-input py-2 text-sm" value={settings.venueName} onChange={(e) => setSettings({ ...settings, venueName: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Venue City</label>
            <input className="cyber-input py-2 text-sm" value={settings.venueCity} onChange={(e) => setSettings({ ...settings, venueCity: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Format Label</label>
            <input className="cyber-input py-2 text-sm" value={settings.formatLabel} onChange={(e) => setSettings({ ...settings, formatLabel: e.target.value })} />
          </div>

          {/* Fee Configuration */}
          <div>
            <label className="mb-1 block text-xs text-cyan-300">Individual Fee ({settings.currency})</label>
            <input type="number" className="cyber-input py-2 font-mono text-sm" value={settings.individualFee} onChange={(e) => setSettings({ ...settings, individualFee: Number(e.target.value) })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-cyan-300">Team Flat Fee ({settings.currency})</label>
            <input type="number" className="cyber-input py-2 font-mono text-sm" value={settings.teamFeeFlat} onChange={(e) => setSettings({ ...settings, teamFeeFlat: Number(e.target.value) })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-cyan-300">Fee Mode</label>
            <select className="cyber-input py-2 text-sm" value={settings.feeMode} onChange={(e) => setSettings({ ...settings, feeMode: e.target.value as "FLAT_TEAM" | "PER_PERSON" })}>
              <option value="FLAT_TEAM" className="bg-[#090d18]">Flat Fee Per Team</option>
              <option value="PER_PERSON" className="bg-[#090d18]">Per Member Fee</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Team Fee Per Member</label>
            <input type="number" className="cyber-input py-2 font-mono text-sm" value={settings.teamFeePerMember} onChange={(e) => setSettings({ ...settings, teamFeePerMember: Number(e.target.value) })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Min Team Size</label>
            <input type="number" className="cyber-input py-2 font-mono text-sm" value={settings.minTeamSize} onChange={(e) => setSettings({ ...settings, minTeamSize: Number(e.target.value) })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Max Team Size</label>
            <input type="number" className="cyber-input py-2 font-mono text-sm" value={settings.maxTeamSize} onChange={(e) => setSettings({ ...settings, maxTeamSize: Number(e.target.value) })} />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Support Email</label>
            <input type="email" className="cyber-input py-2 text-sm" value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Support Phone</label>
            <input className="cyber-input py-2 text-sm" value={settings.supportPhone} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Total Prize Pool Label</label>
            <input className="cyber-input py-2 text-sm" value={settings.statsPrizePool} onChange={(e) => setSettings({ ...settings, statsPrizePool: e.target.value })} />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs text-slate-400">Registration deadline (ISO date and timezone)</label>
            <input required className="cyber-input py-2 text-sm" value={settings.registrationDeadlineIso}
              onChange={e => setSettings({ ...settings, registrationDeadlineIso: e.target.value })} />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-violet-500 to-cyan-400 px-7 py-3 font-display text-sm font-bold uppercase tracking-wider text-slate-950 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save All Event Settings
        </button>
      </form>
    </div>
  );
}
