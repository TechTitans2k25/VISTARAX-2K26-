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
              className="min-h-11 rounded-xl border border-[var(--border-subtle)] px-4 text-base font-bold aria-pressed:bg-pink-700 aria-pressed:text-white">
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
      {!portal && <div className="text-center">
        <img className="mx-auto rounded-xl" width="164" height="164" src={demoQr} alt="Sample QR containing only a do not pay message" />
        <p className="mt-2 text-base font-bold text-[var(--accent-1)]">Demo only · Do not pay</p>
      </div>}
    </div>
  );
}
