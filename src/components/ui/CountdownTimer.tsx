"use client";

import { useEffect, useState } from "react";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  started: boolean;
}

function calcTimeLeft(targetIso: string): TimeLeft {
  const target = new Date(targetIso).getTime();
  const now = Date.now();
  const diff = target - now;
  if (Number.isNaN(target) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, started: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    started: false,
  };
}

export function CountdownTimer({ targetIso }: { targetIso: string }) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    setTimeLeft(calcTimeLeft(targetIso));
    const id = setInterval(() => setTimeLeft(calcTimeLeft(targetIso)), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  const items = [
    { label: "DAYS", value: timeLeft ? String(timeLeft.days).padStart(2, "0") : "--" },
    { label: "HRS", value: timeLeft ? String(timeLeft.hours).padStart(2, "0") : "--" },
    { label: "MIN", value: timeLeft ? String(timeLeft.minutes).padStart(2, "0") : "--" },
    { label: "SEC", value: timeLeft ? String(timeLeft.seconds).padStart(2, "0") : "--" },
  ];

  if (timeLeft?.started) {
    return (
      <div className="inline-flex items-center gap-2.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
        Hackathon Arena Is Live
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3" role="timer" aria-label="Countdown to event start">
      {items.map((item) => (
        <div
          key={item.label}
          className="glass-panel flex min-w-[66px] flex-col items-center rounded-xl border border-cyan-400/20 px-3 py-2.5 sm:min-w-[76px] sm:px-4"
        >
          <span className="font-mono text-xl font-bold tabular-nums text-white sm:text-2xl">
            {item.value}
          </span>
          <span className="mt-0.5 font-mono text-[10px] tracking-[0.22em] text-cyan-300/80">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}
