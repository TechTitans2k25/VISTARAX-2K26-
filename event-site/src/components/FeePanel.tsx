"use client";

import { useState } from "react";
import { demoQr } from "@/lib/sample";

export function FeePanel({ portal }: { portal: string }) {
  const [size, setSize] = useState(1);
  return (
    <div className="mt-7 grid items-center gap-7 text-left sm:grid-cols-[1fr_auto]">
      <div>
        <p className="text-base font-semibold">₹300 per participant</p>
        <div className="my-4 flex flex-wrap gap-2" role="group" aria-label="Total participants including the leader">
          {[1, 2, 3, 4].map(n => (
            <button key={n} type="button" onClick={() => setSize(n)} aria-pressed={size === n}
              className="min-h-11 rounded-xl border border-[var(--border-subtle)] px-4 text-base font-bold aria-pressed:bg-[var(--accent-1)] aria-pressed:text-[var(--on-accent)]">
              {n === 1 ? "Solo" : n + " people"}
            </button>
          ))}
        </div>
        <output className="font-display text-3xl font-bold" aria-live="polite">
          ₹{(size * 300).toLocaleString("en-IN")} total
        </output>
        <p className="mt-2 text-base text-[var(--text-secondary)]">
          {size === 1 ? "Individual entry" : "Includes the team leader and " + (size - 1) + (size === 2 ? " teammate" : " teammates")}
        </p>
      </div>
      {portal && <aside className="max-w-xs rounded-2xl border border-[var(--border-subtle)] bg-[var(--chip-bg)] p-5">
        <h3 className="font-display text-lg font-bold">Check before paying</h3>
        <p className="mt-2">Sudalai S</p>
        <p className="break-all text-base font-semibold text-[var(--accent-1)]">sankarank1977-1@okaxis</p>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">Use the QR shown after you save your entry. If your UPI app shows different details, stop and call <a className="underline" href="tel:+919791557351">9791557351</a>.</p>
      </aside>}
      {!portal && <div className="text-center">
        <img className="mx-auto rounded-xl" width="164" height="164" src={demoQr} alt="Sample QR containing only a do not pay message" />
        <p className="mt-2 text-base font-bold text-[var(--accent-1)]">Demo only · Do not pay</p>
      </div>}
    </div>
  );
}
