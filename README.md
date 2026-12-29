# VISTARAX 2K26

TECH TITANS · Department of Information Technology · Dhanalakshmi Srinivasan University

## GitHub Pages registration

[Event website](https://techtitans2k25.github.io/VISTARAX-2K26-/) · [Register or check status](https://techtitans2k25.github.io/VISTARAX-2K26-/registration/)

The static Next.js site collects each participant’s details, displays the approved UPI QR and accepts a bank reference and receipt. Enter solo or in teams of two to four at ₹300 per person. Use [Check status](https://techtitans2k25.github.io/VISTARAX-2K26-/registration/?status=1) with the team lead’s email and a fresh six-digit OTP to resume payment or check status. No Google account is required to register. Registration stays open until the organizer closes it.

Only the public Apps Script deployment ID belongs in `event-site/registration.json`. The registration service stores entries in a private Sheet and receipts in a restricted Drive folder. Keep configured scripts, storage IDs, access codes, screenshots and exports out of Git. The [organizer guide](apps-script/README.md) covers deployment and payment review.

### Reviewing registrations

- Use the **Website** tab for bank review and **Roster** for individual participants. Keep legacy tabs for past records. Use filter views to avoid moving rows.
- Check the actual receiving bank account for the amount, date, recipient and unique UTR. A screenshot alone cannot confirm a payment.
- In the same row, enter the bank UTR in **H**, the amount credited in rupees in **I**, then copy the matching registration ID from **B** into **J**. Only do this when the credit matches. The review job checks every five minutes and can email the team lead once confirmed.

### Testing the website

Run `npm ci --legacy-peer-deps`, `npx next build event-site`, `node tests/pages.mjs` and `node tests/portal.mjs`. The portal tests simulate storage, mail, QR and payment review with synthetic data. Check the deployed page as well, since these tests do not verify real Google permissions or bank transfers.

## Alternative self-hosted application

The following sections apply only to the original server deployment. Its configuration and draft fees are independent of GitHub Pages.

This is a Next.js server with Prisma and a private SQLite database. Google Sheets receives a one-way copy. Changing a cell cannot approve a payment. The existing UPI QR workflow requires an organizer to check the receiving bank account. This project has no bank API or automatic confirmation emails.

**Keep registration closed until you have verified the real payee, storage, fees and Google integration.** New databases start closed. The initial pricing remains ₹200 solo or ₹600 per team. Check these values with the college before opening.

## Local preview on Windows, macOS or Linux

Use Node.js 24 with npm and Git. Start in the project folder.

1. Run `npm run init:local` to make a private .env with independent random secrets and a random admin password. It refuses to overwrite an existing .env.
2. Set SEED_ADMIN_EMAIL in .env. Keep the generated SEED_ADMIN_PASSWORD in a password manager. Use a separate development database. Never commit .env.
3. Run `npm run quickstart` and open http://localhost:3000/login. Sign in with the seed account. The event settings tab controls registration. For a local simulation use only synthetic participants and a nonpayment test image. With both Turnstile variables empty, development skips the challenge. Never expose the dev server to the public.

Run the checks from a fresh checkout with no real secrets, .env files or data.

```sh
npm ci --legacy-peer-deps
npm run build
npm run typecheck
npm test
npm audit
```

The tests start the production build on loopback with a disposable database, synthetic images and simulated external providers. They also execute Code.gs against a local simulator. They do not test real Google permissions, bank credits or live Turnstile keys.

## Updating an existing installation

1. Pause new registrations, stop writes and back up the database, SQLite sidecars, private storage, the Google Sheet and deployment settings. Test restoration to a separate location. Keep the backups encrypted and restricted.
2. Preserve the exact storage paths and DATABASE_URL. A relative SQLite path is resolved from the Prisma schema directory. The new Compose configuration uses a named volume. Existing bind mounts will not automatically move into that volume. Migrate the old database, QR and receipts first or retain the old mounts. Never use an empty database against a populated Sheet.
3. On a staging copy, install from the lockfile, run `npx prisma generate` and `npm run db:push` to add the Session table and update defaults. Stop if Prisma reports data loss. Do not reset or force a migration. Check record counts. Repeat on the backed-up installation while offline. The old Supabase example is incompatible with this schema.
4. Replace all old example credentials and secrets. Review existing admin and tester accounts. Seeding preserves existing passwords and settings. To change a password offline, set SEED_ADMIN_EMAIL to the existing organizer and SEED_ADMIN_PASSWORD to a new random value. Run `node --env-file-if-exists=.env scripts/rotate-admin.mjs` for each authorized administrator. Remove the bootstrap password from runtime configuration afterwards. The previous cookies expire on upgrade.
5. Set the new production variables and replace the Apps Script deployment as described below. Recheck existing payment approvals against the receiving account. Resolve pending registrations with an old or missing payee snapshot individually. Never tell them to pay twice.
6. In case of failure, close registration and preserve any new payments. Restore the matched database, uploads and app backup offline and reconcile changes before reopening. Do not reactivate unsigned endpoints.

## Configure the private Google Sheet

Use a dedicated spreadsheet. Keep General access **Restricted**, disable public publishing and review editors. An editor of a bound script may read its properties. Only trusted organizers should edit it. Rotate any keys that may have been shared previously. The old repo included a sheet identifier. Removing it from new source does not remove it from Git history or change Google permissions.

1. Back up existing data. The app owns columns A through W in the Registrations tab. Sync All replaces rows in those columns with the database snapshot. Keep manual notes elsewhere.
2. In Extensions → Apps Script, replace the webhook with [Code.gs](google-sheets/Code.gs). Under Project Settings → Script properties set WEBHOOK_SECRET to the private 64-hex GOOGLE_SHEETS_WEBHOOK_SECRET and SPREADSHEET_ID to the matching GOOGLE_SHEETS_SPREADSHEET_ID.
3. Deploy a new web app version as the owner with anonymous access to the signed endpoint if your organization permits it. Restrict spreadsheet access independently. Archive previous web app deployments. Put the resulting https://script.google.com/macros/s/.../exec URL in GOOGLE_APPS_SCRIPT_WEBHOOK_URL. Save these values only in private configuration.
4. For organizations that disallow this deployment, leave the webhook URL empty. Enable Sheets API, create the Registrations tab, share only this spreadsheet with the service account, and set GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY and GOOGLE_SHEETS_SPREADSHEET_ID. Use a dedicated account. Archive the old webhook.
5. Test with a staging sheet and one synthetic registration. Check the reference including any leading zero, payment state, row count and access from a signed-out browser. Open Admin → Event & QR Settings → Sync All only after confirming the target and database. Background sync is best effort. After network errors, restarts or quota failures, reconcile the database with the Sheet and run Sync All. Private screenshots and internal notes stay off the Sheet.

## Production server

Use one persistent Node.js 24 process on an encrypted disk behind an HTTPS reverse proxy. GitHub Pages cannot run the API. Ephemeral or multi-instance hosting requires a shared database, private object storage and shared rate limiting first. Never run this build on a public development server.

- Set APP_ORIGIN to the exact public HTTPS origin without a trailing slash. Redirect other hostnames to that one. Generate fresh keys with `npm run init:local` in a clean private directory containing .env.example. Use separate development and production values. Never supply secrets through NEXT_PUBLIC variables.
- Set PRIVATE_STORAGE_DIR outside the public tree and DATABASE_URL to a durable SQLite file. Protect both with service-user permissions. Use a real SUPPORT_EMAIL and a separate admin login.
- Restrict the Cloudflare Turnstile widget to the event hostname. Set TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY. Tokens are checked server-side for the register action and hostname. Use production keys.
- Check the college-approved QR in a real UPI app **without sending funds**. Confirm the exact receiving ID and name with the organizer independently. Use a static QR without a fixed amount. Set OFFICIAL_UPI_ID and OFFICIAL_UPI_NAME. On Windows run `(Get-FileHash .\\official.png -Algorithm SHA256).Hash` on the approved file. On Linux use `sha256sum official.png`. Put the 64-character result in OFFICIAL_QR_SHA256. The fingerprint checks for file changes and cannot identify the owner of a bank account.
- Configure the proxy to overwrite X-Real-IP with the actual client IP, block direct access to port 3000 and cap requests at 6 MiB. Only then set TRUST_PROXY=true. Otherwise all visitors share one rate limit. Use edge limits too. Avoid logging sensitive paths, cookies or request bodies. Limit admin access at the proxy using an additional identity check or a private network.
- Run `npm run preflight`. This checks the shape of the settings only. On a fresh database run `npm run db:setup` once. Build with `npm run build`, then use `npm start -- --hostname 127.0.0.1` behind the proxy. Remove the seed password from runtime after setup. Keep system clocks synchronized.
- Alternatively, for a **fresh** Docker Compose server use `docker compose build`, `docker compose run --rm vistarax npm run db:setup` and `docker compose up -d`. The persistent volume is mounted at /data. Back it up. Never remove it during deployment. Configure the host HTTPS proxy separately.

## Before accepting money

1. Sign in as organizer, upload the exact approved image and check the recipient again on another phone. Review the fee mode, deadlines, track capacity, team sizes, support phone, venue and policies. A missing or mismatched QR blocks production registration.
2. Use staging to prove registration, receipt submission, rejection, corrected submission, approval, logout and Sheets synchronization. Test a restart and restore. Check mobile Turnstile. Then open registration in Admin.
3. Ask for a cropped receipt and the 12-digit UPI bank reference. Compare amount, recipient, date, successful credit and reference against the **receiving account**, including any duplicate claim. Type the credited reference and amount into the review form. Approve only after independent reconciliation. A screenshot or matching typed values alone cannot prove settlement. A rejected reference stays reserved until corrected. Escalate disputed references to the organizer.
4. Check entry against the live confirmed record and ID. A printed pass alone is insufficient. Monitor storage, rate limits, audit logs and Sheet sync. Agree a retention period with the college and delete unneeded copies including exports, receipts and backups according to that policy. There is no automatic purge.

External references include [Cloudflare validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [Google Apps Script web apps](https://developers.google.com/apps-script/guides/web) and [Apps Script signing](https://developers.google.com/apps-script/reference/utilities/utilities).
