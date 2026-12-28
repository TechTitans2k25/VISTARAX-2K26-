"use client";

import {
  BrainCircuit,
  Globe,
  ShieldCheck,
  Landmark,
  HeartPulse,
  Leaf,
  Sparkles,
  Rocket,
  Lock,
  BadgeCheck,
  Zap,
  Code2,
  UploadCloud,
  Gavel,
  Trophy,
  Cpu,
  Terminal,
  Layers,
  Radar,
  Atom,
  type LucideProps,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  BrainCircuit,
  Globe,
  ShieldCheck,
  Landmark,
  HeartPulse,
  Leaf,
  Sparkles,
  Rocket,
  Lock,
  BadgeCheck,
  Zap,
  Code2,
  UploadCloud,
  Gavel,
  Trophy,
  Cpu,
  Terminal,
  Layers,
  Radar,
  Atom,
};

export const AVAILABLE_TRACK_ICONS = Object.keys(ICON_MAP);

export function DynamicIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = ICON_MAP[name] || Cpu;
  return <Icon {...props} />;
}
