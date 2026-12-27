import { headers } from "next/headers";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CursorGlow } from "@/components/ui/CursorGlow";
import { ThemeProvider } from "@/components/ThemeProvider";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

export const metadata: Metadata = {
  title: "VISTARAX 2K26 — 24-Hour Hackathon | DSU • Dept. of IT • TECH TITANS",
  description:
    "VISTARAX 2K26 is a 24-hour hackathon organized by TECH TITANS, Department of Information Technology, Dhanalakshmi Srinivasan University. Code. Create. Conquer.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#090314",
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('vx_theme')||'dsu';document.documentElement.setAttribute('data-theme',t);document.documentElement.classList.toggle('dark',t!=='light');}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") || undefined;
  return (
    <html lang="en" data-theme="dsu" className="dark" suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[var(--bg-void)] text-[var(--text-primary)] antialiased selection:bg-pink-500/30">
        <ThemeProvider>
          <LoadingScreen />
          <CursorGlow />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
