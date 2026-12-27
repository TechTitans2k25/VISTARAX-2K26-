# VISTARAX 2K26 — 24-Hour Hackathon Registration Platform

Organized by **TECH TITANS**, **Department of Information Technology**, **Dhanalakshmi Srinivasan University (School of Engineering & Technology)**.

A fast, mobile-first, multi-theme 3D hackathon registration website with **Google Sheets backend sync**, **official UPI QR payment verification**, **hardened transaction security**, and full **Participant & Admin Dashboards**.

---

## Quick Run (1 Minute After Cloning from GitHub)

```bash
git clone <YOUR_GITHUB_REPO_URL>
cd <REPO_FOLDER>
cp .env.example .env      # Fill SESSION_SECRET, SEED_ADMIN_PASSWORD, OFFICIAL_UPI_ID, & optional Google Sheets vars
npm install --legacy-peer-deps
npm run db:setup          # Generates Prisma client, pushes SQLite schema, seeds VISTARAX 2K26
npm run dev
```

Or using Docker:
```bash
docker compose up --build
```

Open `http://localhost:3000`.

---

## Key Upgrades Included

1. **VISTARAX 2K26 Official Event Data**:
   - Proposal letter mission, vision, organizer branding (`DSU • Dept. of IT • TECH TITANS`), and **6 evaluation criteria** (*Innovation, Technical Implementation, Functionality, Feasibility, Impact, Presentation*).
   - Complete **24-hour poster agenda** (`11:00 AM` → `11:30 AM`) with mobile-friendly horizontal phase filter chips.
2. **4 Switchable Themes** (persisted in `localStorage`, zero flash):
   - **DSU Magenta** (inspired by the official poster), **Cyber Void**, **Matrix Bio**, and **Solar Daylight** (light theme).
   - 3D Hero Quantum Core dynamically reacts to the selected theme colors!
3. **Ultra-Fast CSS 3D Loading Screen**:
   - Lightweight GPU-accelerated CSS 3D gyroscopic cube loader (< 3 KB, zero WebGL delay, runs once per session, tap anywhere to skip).
4. **Mobile-First Experience**:
   - Sticky **Mobile Bottom Action Dock** (`Home`, `Tracks`, `Register`, `Agenda`, `Theme`).
   - One-tap **Open in UPI App (GPay / PhonePe / Paytm)** deep-link on mobile payments pre-filled with the exact server-computed fee and official UPI ID.
5. **Google Sheets Live Backend Sync** (non-blocking — zero slowdown!):
   - **Option A (Recommended, 2-min setup):** Deploy `google-sheets/Code.gs` as a Google Apps Script Web App, paste the URL + secret into `.env` (`GOOGLE_APPS_SCRIPT_WEBHOOK_URL` & `GOOGLE_SHEETS_WEBHOOK_SECRET`).
   - **Option B:** Direct Google Sheets API v4 via Service Account JWT (`GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`).
   - Every new registration, payment proof upload, and admin approval/rejection auto-syncs asynchronously to your Google Sheet, plus a one-click **Sync All to Google Sheets** button inside **Admin → Event & QR Settings**.
6. **Hardened Security for QR & Payments**:
   - **SHA-256 QR Tamper Detection**: `/api/settings/qr` verifies the cryptographic SHA-256 hash of the official QR file before serving it; blocks serving immediately if modified on disk.
   - **Duplicate Payment Screenshot Fraud Prevention**: SHA-256 hashing rejects reusing the exact same payment screenshot across different registrations.
   - **Unique UTR Enforcement & Manual-Only Verification**: Uploading a screenshot NEVER auto-approves payment.
   - **Rate Limiting & Brute-Force Protection**: Sliding-window limits on login, registration, and payment proof uploads; failed admin logins are written to `AuditLog`.
   - **CSRF / Same-Origin Checks** on state-changing routes + strict **Content-Security-Policy (CSP)** headers.
   - **Private Storage Outside `public/`**: Payment screenshots and QR image are never publicly listable.
   - **Secrets Stay Out of GitHub**: `.env`, `storage/`, and `prisma/*.db` are strictly gitignored.

---

## Security Reminder Before Going Live Publicly
- Configure your **Admin** and **Tester** credentials strictly inside `.env` (never commit `.env` to GitHub!).
- For public production hosting, use **strong unique passwords** and a randomly generated 64-hex `SESSION_SECRET`.
- Upload your official UPI QR image inside **Admin Dashboard → Event & QR Settings** (or copy it locally to `storage/qr/official-vistarax-qr.jpg` and set `OFFICIAL_UPI_ID` / `OFFICIAL_UPI_NAME` in `.env` before running `npm run db:seed`).
- Update the placeholder hall name, exact dates, prize cash amounts, and registration fee in **Admin Dashboard → Event & QR Settings**.

---

## Stack
- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 (CSS Variable Multi-Theme Engine)
- Three.js / React Three Fiber + Framer Motion + Lucide Icons + Recharts
- Prisma ORM (SQLite local zero-config; swap to PostgreSQL via `supabase/schema.sql`)
- Google Sheets Sync (Apps Script Webhook & Google Sheets API v4)
- ExcelJS (`.xlsx`) & Formula-Safe CSV Export
