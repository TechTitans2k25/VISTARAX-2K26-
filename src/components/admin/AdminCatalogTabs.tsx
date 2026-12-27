"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { AVAILABLE_TRACK_ICONS, DynamicIcon } from "../DynamicIcon";

export function TracksManager({ onChanged }: { onChanged?: () => void }) {
  const [tracks, setTracks] = useState<Array<{
    id: string; slug: string; title: string; shortDescription: string; description: string;
    iconName: string; accentColor: string; prizeNote: string; maxTeams: number; sortOrder: number; isActive: boolean;
    _count?: { registrations: number };
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState({
    slug: "", title: "", shortDescription: "", description: "",
    iconName: "Cpu", accentColor: "#00F0FF", prizeNote: "Special Track Award", maxTeams: 40, sortOrder: 10,
  });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/tracks");
    const json = await res.json();
    setTracks(json.tracks || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/tracks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, maxTeams: Number(form.maxTeams), sortOrder: Number(form.sortOrder), isActive: true }),
    });
    const json = await res.json();
    if (!res.ok) return setMsg({ ok: false, text: json.error || "Failed to add track." });
    setMsg({ ok: true, text: `Track "${json.track.title}" created.` });
    setForm({ slug: "", title: "", shortDescription: "", description: "", iconName: "Cpu", accentColor: "#00F0FF", prizeNote: "Special Track Award", maxTeams: 40, sortOrder: 10 });
    await load();
    onChanged?.();
  }

  async function toggleActive(id: string, current: boolean) {
    await fetch(`/api/admin/tracks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !current }),
    });
    await load();
    onChanged?.();
  }

  async function handleDelete(id: string) {
    setMsg(null);
    const res = await fetch(`/api/admin/tracks/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) return setMsg({ ok: false, text: json.error || "Delete failed." });
    setMsg({ ok: true, text: "Track removed." });
    await load();
    onChanged?.();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="glass-panel rounded-2xl p-6">
        <h3 className="font-display text-lg font-bold text-white">Add Hackathon Track</h3>
        {msg && (
          <div className={`mt-3 flex items-center gap-2 rounded-xl border p-3 text-xs ${msg.ok ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200" : "border-rose-400/35 bg-rose-500/10 text-rose-200"}`}>
            {msg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {msg.text}
          </div>
        )}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input className="cyber-input py-2 text-sm" placeholder="Track Title (e.g., Space Tech)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, slug: form.slug || e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") })} required />
          <input className="cyber-input py-2 font-mono text-xs" placeholder="slug-id" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required />
          <select className="cyber-input py-2 text-sm" value={form.iconName} onChange={(e) => setForm({ ...form, iconName: e.target.value })}>
            {AVAILABLE_TRACK_ICONS.map((ic) => <option key={ic} value={ic} className="bg-[#090d18]">{ic}</option>)}
          </select>
          <input type="color" className="h-10 w-full cursor-pointer rounded-xl border border-white/15 bg-black/40 p-1" value={form.accentColor} onChange={(e) => setForm({ ...form, accentColor: e.target.value })} />
          <input className="cyber-input py-2 text-sm sm:col-span-2" placeholder="Short description" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} required />
          <input className="cyber-input py-2 text-sm" placeholder="Prize note" value={form.prizeNote} onChange={(e) => setForm({ ...form, prizeNote: e.target.value })} />
          <input type="number" className="cyber-input py-2 text-sm" placeholder="Max Teams" value={form.maxTeams} onChange={(e) => setForm({ ...form, maxTeams: Number(e.target.value) })} />
          <textarea className="cyber-input py-2 text-sm sm:col-span-3" rows={2} placeholder="Full description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950">
            <Plus className="h-4 w-4" /> Add Track
          </button>
        </div>
      </form>

      {loading ? <Loader2 className="h-6 w-6 animate-spin text-cyan-400" /> : (
        <div className="grid gap-3 md:grid-cols-2">
          {tracks.map((t) => (
            <div key={t.id} className="glass-panel flex items-start justify-between gap-4 rounded-2xl p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${t.accentColor}22`, color: t.accentColor }}>
                  <DynamicIcon name={t.iconName} className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-display font-bold text-white">{t.title}</h4>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                      {t._count?.registrations ?? 0} regs
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{t.shortDescription}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleActive(t.id, t.isActive)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
                    t.isActive ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300" : "border-slate-600 bg-slate-800 text-slate-400"
                  }`}
                >
                  {t.isActive ? "Active" : "Hidden"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(t.id)}
                  className="rounded-lg border border-rose-400/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                  aria-label="Delete track"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PrizesManager() {
  const [prizes, setPrizes] = useState<Array<{
    id: string; rankLabel: string; title: string; amountText: string; perks: string; tier: string; isActive: boolean;
  }>>([]);
  const [form, setForm] = useState({ rankLabel: "SPECIAL AWARD", title: "", amountText: "", perks: "", tier: "SPECIAL", sortOrder: 10 });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/prizes");
    const json = await res.json();
    setPrizes(json.prizes || []);
  }
  useEffect(() => { load(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/prizes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, isActive: true }),
    });
    if (res.ok) {
      setMsg("Prize added.");
      setForm({ rankLabel: "SPECIAL AWARD", title: "", amountText: "", perks: "", tier: "SPECIAL", sortOrder: 10 });
      load();
    }
  }

  async function handleDel(id: string) {
    await fetch(`/api/admin/prizes/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="glass-panel rounded-2xl p-6">
        <h3 className="font-display text-lg font-bold text-white">Add Prize / Reward</h3>
        {msg && <p className="mt-2 text-xs text-emerald-300">{msg}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input className="cyber-input py-2 text-sm" placeholder="Rank Label (e.g., 1ST PLACE)" value={form.rankLabel} onChange={(e) => setForm({ ...form, rankLabel: e.target.value })} required />
          <input className="cyber-input py-2 text-sm" placeholder="Prize Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <input className="cyber-input py-2 text-sm" placeholder="Amount (e.g., ₹50,000)" value={form.amountText} onChange={(e) => setForm({ ...form, amountText: e.target.value })} required />
          <select className="cyber-input py-2 text-sm" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
            {["FIRST", "SECOND", "THIRD", "SPECIAL", "PERK"].map((t) => <option key={t} value={t} className="bg-[#090d18]">{t}</option>)}
          </select>
          <input className="cyber-input py-2 text-sm sm:col-span-3" placeholder="Perks & inclusions" value={form.perks} onChange={(e) => setForm({ ...form, perks: e.target.value })} required />
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2 text-xs font-bold uppercase text-slate-950">
            <Plus className="h-4 w-4" /> Add Prize
          </button>
        </div>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {prizes.map((p) => (
          <div key={p.id} className="glass-panel flex flex-col justify-between rounded-2xl p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300">{p.rankLabel}</span>
                <button type="button" onClick={() => handleDel(p.id)} className="text-rose-400 hover:text-rose-200" aria-label="Delete prize">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <h4 className="mt-2 font-display text-lg font-bold text-white">{p.title}</h4>
              <div className="font-mono text-sm font-bold text-cyan-300">{p.amountText}</div>
              <p className="mt-2 text-xs text-slate-400">{p.perks}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SponsorsManager() {
  const [sponsors, setSponsors] = useState<Array<{
    id: string; name: string; tier: string; logoText: string; websiteUrl: string | null; description: string | null;
  }>>([]);
  const [form, setForm] = useState({ name: "", tier: "GOLD", logoText: "", websiteUrl: "", description: "" });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/sponsors");
    const json = await res.json();
    setSponsors(json.sponsors || []);
  }
  useEffect(() => { load(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/sponsors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, isActive: true, sortOrder: 10 }),
    });
    const json = await res.json();
    if (!res.ok) return setMsg(json.error || "Failed to add sponsor.");
    setMsg("Sponsor added.");
    setForm({ name: "", tier: "GOLD", logoText: "", websiteUrl: "", description: "" });
    load();
  }

  async function handleDel(id: string) {
    await fetch(`/api/admin/sponsors/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="glass-panel rounded-2xl p-6">
        <h3 className="font-display text-lg font-bold text-white">Add Sponsor / Partner</h3>
        {msg && <p className="mt-2 text-xs text-cyan-300">{msg}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input className="cyber-input py-2 text-sm" placeholder="Company Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, logoText: form.logoText || e.target.value.toUpperCase().slice(0, 16) })} required />
          <input className="cyber-input py-2 font-mono text-sm uppercase" placeholder="Logo Wordmark" value={form.logoText} onChange={(e) => setForm({ ...form, logoText: e.target.value })} required />
          <select className="cyber-input py-2 text-sm" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
            {["PLATINUM", "GOLD", "SILVER", "COMMUNITY", "KNOWLEDGE"].map((t) => <option key={t} value={t} className="bg-[#090d18]">{t}</option>)}
          </select>
          <input className="cyber-input py-2 text-sm" placeholder="https://example.com" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} />
          <input className="cyber-input py-2 text-sm" placeholder="Short description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-4 py-2 text-xs font-bold uppercase text-slate-950">
            <Plus className="h-4 w-4" /> Add Sponsor
          </button>
        </div>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sponsors.map((s) => (
          <div key={s.id} className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] text-cyan-300">{s.tier}</span>
              <button type="button" onClick={() => handleDel(s.id)} className="text-rose-400 hover:text-rose-200" aria-label="Remove sponsor">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-2 font-display text-lg font-bold tracking-wider text-white">{s.logoText}</div>
            <div className="text-xs text-slate-400">{s.description || s.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnnouncementsManager() {
  const [items, setItems] = useState<Array<{
    id: string; title: string; message: string; priority: string; audience: string; createdAt: string;
  }>>([]);
  const [form, setForm] = useState({ title: "", message: "", priority: "IMPORTANT", audience: "ALL" });

  async function load() {
    const res = await fetch("/api/admin/announcements");
    const json = await res.json();
    setItems(json.announcements || []);
  }
  useEffect(() => { load(); }, []);

  async function handlePost(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm({ title: "", message: "", priority: "IMPORTANT", audience: "ALL" });
      load();
    }
  }

  async function handleDel(id: string) {
    await fetch(`/api/admin/announcements/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handlePost} className="glass-panel rounded-2xl p-6">
        <h3 className="font-display text-lg font-bold text-white">Broadcast Announcement</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <input className="cyber-input py-2 text-sm sm:col-span-1" placeholder="Announcement Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <select className="cyber-input py-2 text-sm" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            <option value="INFO" className="bg-[#090d18]">Priority: INFO</option>
            <option value="IMPORTANT" className="bg-[#090d18]">Priority: IMPORTANT</option>
            <option value="URGENT" className="bg-[#090d18]">Priority: URGENT</option>
          </select>
          <select className="cyber-input py-2 text-sm" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
            <option value="ALL" className="bg-[#090d18]">Audience: All Participants</option>
            <option value="APPROVED_ONLY" className="bg-[#090d18]">Audience: Approved Only</option>
            <option value="PENDING_PAYMENT" className="bg-[#090d18]">Audience: Pending Payment</option>
          </select>
          <textarea className="cyber-input py-2 text-sm sm:col-span-3" rows={3} placeholder="Write message shown inside Participant Dashboards..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
        </div>
        <button type="submit" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 py-2.5 text-xs font-bold uppercase text-slate-950">
          Publish Announcement
        </button>
      </form>

      <div className="space-y-3">
        {items.map((a) => (
          <div key={a.id} className="glass-panel flex items-start justify-between gap-4 rounded-2xl p-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300">{a.priority}</span>
                <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-300">{a.audience}</span>
                <span className="text-[11px] text-slate-500">{new Date(a.createdAt).toLocaleString("en-IN")}</span>
              </div>
              <h4 className="mt-2 font-display font-bold text-white">{a.title}</h4>
              <p className="mt-1 text-xs text-slate-300">{a.message}</p>
            </div>
            <button type="button" onClick={() => handleDel(a.id)} className="text-rose-400 hover:text-rose-200" aria-label="Delete announcement">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
