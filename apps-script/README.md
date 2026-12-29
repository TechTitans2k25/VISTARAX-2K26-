# VISTARAX website service

GitHub Pages serves the entire registration interface at `/VISTARAX-2K26-/registration/`. The public registration endpoint returns JSON. The owner dashboard uses HTML Service. It does not serve a registration form. The old Portal.html file is unused.

## Organizer controls

Keep the Apps Script project, spreadsheet, QR source and receipts folder restricted to the owner. The QR image and payee details are displayed to registered participants. Protect the GitHub and Google accounts with two-factor authentication. Review changes to the website, deployment ID, QR and release workflow. An account with publishing rights can alter the site.

- In Apps Script project settings, set the script property `MODE` to `CLOSED` to pause new entries, QR requests and receipt uploads. Status checks continue. Update the site notice separately. Preserve an assistance channel for anyone who paid before closure.
- Set `MODE` to `PRE_REGISTER` for details only. For approved payments use `LIVE` with either a future ISO timestamp in `DEADLINE` or no deadline and `UNTIL_CLOSED=YES`.
- The server checks the approved payee, UPI ID, QR file digest and ₹300 fee. The website independently checks the original WebP digest, name, UPI ID and total. If anything changes, pause collection and verify with the organizer before updating both versions. The QR does not contain a fixed amount.
- Public requests use simple text POSTs with JSON bodies. Only the listed actions are accepted. Use a fresh status OTP emailed to the unique team lead to resume a registration. Previously issued private codes still work. Treat lost email access and disputed references as organizer support cases. Verify identity privately before making corrections.
- The visual check and cache counters reduce basic spam. They do not authenticate the student or protect against all abuse. Monitor Apps Script executions, quotas, Drive storage and failed uploads. Delete records when the event's retention period ends.

## Bank review

Use Website for registrations and Roster for one row per person. Leave the header at B5:Z5, keep the roster formula intact and use filter views. If an earlier intake was used, check its records too. Duplicate checks in the service cover Website only.

1. For an Under review row, compare the claimed UTR in F and receipt in G against an actual bank credit. Confirm the date, receiver, amount and payer. Never rely on an image alone.
2. Enter the bank's 12-digit UTR in H and the amount in I. Only after checking the credit, enter the matching registration ID from B in J. Leave unmatched entries pending.
3. The scheduled review job checks the row every five minutes and updates the website status. It attempts a confirmation email to the lead after a match. K tracks mail delivery attempts. Check the sent mailbox before retrying uncertain delivery. A queued email can be retried after quota resets.

## Rebuilding the private deployment

The deployed service is already configured. To rebuild on a separate test account, create an owner-only spreadsheet with the Website tab and exact VX.headers at B5:Z5, and a private receipts folder. Use an isolated test deployment for test data.

1. Set VX_SHEET and VX_FOLDER in a private environment, plus VX_QR_FILE, VX_QR_PATH, VX_UPI and VX_RECEIVER only for an independently checked, approved QR. Run `node scripts/pack-portal.mjs` and keep its output outside the repository. Do not put credentials in the public settings file.
2. Use a standalone Apps Script project running as the owner. In the private editor, run setup_ once using a temporary wrapper such as `function initializeWebsite() { setup_() }`. For a fresh approved live deployment, call openRegistration_ from that wrapper only after checking the recipient, image and collection window. Remove the wrapper and save before deployment.
3. Deploy the web app as the owner with access set to Anyone. Only the HTTP endpoint should accept public access. For updates use Manage deployments and choose a new version for the same deployment. Store the published deployment ID in event-site/registration.json. Keep the Sheet, project and receipt folder private.
4. Check the live registration page from GitHub Pages, the displayed totals and the owner-only storage. Verify the QR with a UPI app before sharing. Never send funds for a test.


## Team lead email verification and organizer dashboard

Build the private script using pack-portal.mjs. This includes Admin.html in the same Apps Script file.
Deploy the backward-compatible Apps Script backend before the email status frontend. Replace the code
in the same private project, preserving its script properties, owner, deployment ID and review trigger.
Use Deploy → Manage deployments → Edit → New version. Do not leave older public web apps pointing
to the same sheet with write access. Test the updated /exec endpoint and the owner view.

New teams request an email code after the visual check. Only the team lead is verified.
The script requires a matching six-digit code in the same browser, expires it after ten minutes,
and consumes it on verification. After five failed guesses or cache eviction a fresh code is needed.
A resend needs a new visual challenge. Mail delivery and confirmation share the Google account quota.
When five recipients or fewer remain, new code delivery pauses to reserve confirmation capacity.
Open /registration/?status=1 to check an entry even when registration is closed. Sign-in and registration
codes have separate purposes. Status sign-in only emails the exact lead address on one Website row.
There is no public list of emails or indication of whether an address matched. Sign-in creates a
browser-bound session for up to 30 minutes. A session can be revoked by signing out. Keep the existing
sheet format and row keys intact. Existing private codes continue to work through the optional saved
code button. If saving times out, check status before retrying. Do not pay twice.

Open the deployed web app URL with ?view=admin while signed in as the sheet owner.
Use a single-account browser profile. Anonymous or unavailable Google identities fail closed.
Use Refresh data to see the latest records, filter Under review and open the private receipt.
After independently verifying the incoming bank credit, enter the UTR and amount from the bank
and confirm the match. This fills H–J only. The scheduled review handles confirmation and mail.
A queued match is included in Under review until processed. The dashboard session expires after
30 minutes or earlier if evicted from cache. Close the tab after use.
