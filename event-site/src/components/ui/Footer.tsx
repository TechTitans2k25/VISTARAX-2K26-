import { BrandLogo } from "./BrandLogo";
import type { PublicEventData } from "@/lib/public-data";

export function Footer({ settings }: { settings: PublicEventData["settings"] }) {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-section-alt)] pb-28 pt-10 lg:pb-10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-6 lg:px-8">
        <div>
          <BrandLogo eventName={settings.eventName} />
          <p className="mt-4 text-[var(--text-secondary)]">{settings.departmentName}<br/>{settings.universityName}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-[var(--text-secondary)]">
          <a href="#tracks">Tracks</a>
          <a href="#timeline">Agenda</a>
          <a href="#faq">FAQ</a>
          <a href="#registration">Registration status</a>
        </nav>
      </div>
    </footer>
  );
}
