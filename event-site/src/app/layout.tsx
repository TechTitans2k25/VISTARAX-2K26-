import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "VISTARAX 2K26 — 24-Hour Hackathon | DSU • Dept. of IT • TECH TITANS",
  description:
    "VISTARAX 2K26 is a 24-hour hackathon organized by TECH TITANS, Department of Information Technology, Dhanalakshmi Srinivasan University. Code. Create. Conquer.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#f5f6f8",
};

// Daylight is already in the HTML. Apply a saved dark theme before first paint.
const themeInitScript = `(function(){
  try {
    var saved = localStorage.getItem('vx_theme');
    if (['cyber','dsu','emerald'].includes(saved)) {
      document.documentElement.dataset.theme = saved;
      document.documentElement.classList.add('dark');
    }
  } catch (_) {}
})();`;

// Run before the browser restores a saved mobile position. Keep shared
// section links intact and never move the viewport after a visitor interacts.
const mobileStart = `(function () {
  if (!matchMedia('(max-width: 850px), (pointer: coarse)').matches) return;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  // A reload should not replay the last section jump. A fresh deep link still works.
  var navigation = performance.getEntriesByType('navigation')[0];
  if (navigation && navigation.type === 'reload' && location.hash) {
    history.replaceState(history.state, '', location.pathname + location.search);
  }
  var touched = false;
  function interact() { touched = true; }
  var events = ['pointerdown', 'touchstart', 'wheel', 'keydown'];
  events.forEach(function (e) { addEventListener(e, interact, { passive: true, once: true }); });
  addEventListener('pageshow', function (event) {
    events.forEach(function (e) { removeEventListener(e, interact); });
    if ((!touched || event.persisted) && !location.hash && window.scrollY > 0) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  });
})();`;

// The server renders the site normally. Opt into the introductory animation
// before first paint only on a new, direct home visit.
const introStart = `(function(){
  if (!['/VISTARAX-2K26-/','/VISTARAX-2K26-/index.html'].includes(location.pathname) ||
      location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    if (sessionStorage.getItem('vx_opened')) return;
    sessionStorage.setItem('vx_opened','1');
  } catch (_) {}
  var root=document.documentElement;
  root.setAttribute('data-vx-intro','pending');
  function unlock(){
    if(root.getAttribute('data-vx-intro')==='pending') root.removeAttribute('data-vx-intro');
    document.removeEventListener('click',skip);
    document.removeEventListener('keydown',skip);
  }
  function skip(e){
    if(e.key==='Escape'||(e.target.closest&&e.target.closest('[data-skip-intro]'))) unlock();
  }
  document.addEventListener('click',skip);
  document.addEventListener('keydown',skip);
  setTimeout(unlock,4200);
})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introStart }} />
        <script dangerouslySetInnerHTML={{ __html: mobileStart }} />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[var(--bg-void)] text-[var(--text-primary)] antialiased selection:bg-orange-500/30">
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
