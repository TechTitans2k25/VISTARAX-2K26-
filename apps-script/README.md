# VISTARAX participant portal

The public [event page](https://techtitans2k25.github.io/VISTARAX-2K26-/) runs from `event-site/`. Only the exported files from that directory reach Pages. Google serves the participant form separately. Never point the portal at an old public sheet or deploy the earlier server sync script alongside this application. The event fee is ₹300 per person. Entries can have 1–4 people including the leader.

## Organizer setup

1. Use the prepared owner-only spreadsheet with the Registrations tab. Row 5, columns B through Z must exactly match the header list in Code.gs. Keep the file and the screenshot folder private to the same Google account. Never publish the Sheet to the web. Keep the script project owner-only as well.
2. Use the private assembled Code.gs from Drive or generate one locally. From the repository root, set VX_SHEET to the private Sheet ID and VX_FOLDER to the receipt folder ID in the local shell. Run `node scripts/pack-portal.mjs > ../VISTARAX-private.gs` and keep the output outside Git. This combines the form, QR sample and server. Rebuild after changing the source.
3. Open a new standalone [Apps Script project](https://script.google.com/home/start), replace the starter code with that single assembled file, save, then run `setup_` as the owner. If the menu hides private functions, use a temporary `function initializeEvent() { setup_(); }` in the unpublished editor. Remove it and save after setup, before any public deployment. Review the spreadsheet, Drive, trigger, identity and email permissions. This installs one five-minute review trigger. No emails go out just for registering.
4. Use **Deploy → New deployment → Web app**. Run as the owner. Choose **Anyone with Google account** for access. Do not grant visitors script editor or Drive access. Test the URL ending in /exec as a signed-in non-owner. If the institution blocks deployment, contact its Workspace admin. Do not make the files public.
5. Put the deployment ID from the tested URL into `event-site/registration.json` and push to main. Only the ID between /s/ and /exec belongs there. No tokens, Sheet IDs or storage IDs belong in GitHub. To update an existing deployment use Manage deployments and select a new version. Deploying a new URL requires updating the Pages link.
6. Confirm the saved registration and fee in the private Sheet. Check that the participant can return with the downloaded code. Test only with organizer-controlled synthetic details. For a payment test, use a separate isolated project, disposable storage and a test inbox. Never approve dummy payments in production.

## Payment controls

To stop accepting registrations and new payments immediately, change MODE to CLOSED in the private project's script properties. Existing codes can still check status. Restore LIVE only with the original approved payment settings. Never publish an editor or test URL. Share the /exec link.

The private script properties are in Project Settings. With MODE set to PRE_REGISTER, the demo image contains only a text warning. No payment instructions, proof uploads or approval are available for new pre-registrations. A blank DEADLINE permits pre-registration until the owner closes it. Set MODE to CLOSED to pause new entries and payments. Participants can still check status. If a transfer was made just before closing, reconcile directly with the organizer before taking further action.

For a new installation with confirmed organizer approval and no scheduled close date, pass VX_QR_PATH, VX_QR_FILE, VX_UPI and VX_RECEIVER to the private packer alongside the storage settings. These identify the original file on disk, the same file in Drive, the account and the receiver. Run `openRegistration_()` once after setup in the unpublished project. It matches the Drive file against the precomputed pin before enabling LIVE. Remove any temporary entry point before deployment. Keep all these values and the assembled source out of Git.

For manual activation, first set MODE to CLOSED. Obtain the college-approved UPI QR as an original amount-free PNG, WebP or JPEG (up to 500 kB) in the owner's private Drive. Independently scan it in the UPI app and verify the destination against the college account. Use an independently distributed college notice for the recipient name and UPI ID. Do not rely on the website alone.

Set QR_FILE_ID, UPI_ID, RECEIVER and DEADLINE in Script Properties. Use an ISO timestamp with the India offset, for example YYYY-MM-DDThh:mm:ss+05:30. Run `pinVerifiedPayment_` in the editor **only after verifying**. The script records the exact image hash, recipient information and fee together. Set MODE to LIVE only after the receiving account is authorized. A changed image or recipient will block new QR displays and uploads. Pinning detects changes after the manual check. It cannot protect against takeover of an administrator's Google account, GitHub account or replacement of the website itself. Protect both accounts with 2FA and restrict main and Pages deployments to trusted reviewers.

## Bank review

The private Participants tab shows one row per person, with role, name, year, department, college, mobile, email, track and team status. It updates from Registrations. Keep the spill area below B6 clear. Make changes only in Registrations. The member cells U to W store name, study year, department, college, mobile and email separated by a space, a vertical bar and a space. Keep this order when correcting a record.

- In the Registrations tab, use the registration ID in B. A participant who submits a screenshot moves to Under review. Open only expected images in Drive preview. The server checks file signatures and size, not image authenticity.
- Check the credit in the actual receiving bank account. Verify payer, date, UTR and full amount. Do not copy the participant's claim as evidence. Enter the bank UTR in H, the actual rupees credited in I, then type the matching registration ID in J last. Never paste formulas or sort individual columns. Leave these inputs blank for disputed claims. Resolve any corrections directly with the organizer after checking the bank.
- The trigger requires a matching ID, unique UTR, submitted proof and the full ₹300 × headcount. It confirms the row and emails the lead. Quota-limited mail queues. If mail shows Sending or Check outbox after a failed run, check Sent mail and execution history before setting K to Queued for a retry. The sender is the Google account that installed the trigger. Replies go to techtitan@gmail.com.
- Keep access codes private. Only hashes are stored. For a lost code, verify the participant offline before supporting a change. For a failed upload check for an unlinked file in Drive before retrying. Avoid asking for a second payment. Remove records and uploads when the approved retention period ends.
- The one-time visual code and rate limits are basic anti-spam controls. Google sign-in limits anonymous submissions. Email ownership is not verified. Google service quotas and availability still apply. Review Apps Script executions and storage sharing regularly. Archive any unused older web app deployments separately. Restricting a spreadsheet alone does not revoke existing scripts.

## Checks

Run `node tests/portal.mjs` for the local simulation. For the event page run `npm ci --legacy-peer-deps`, `npx next build event-site`, then `node tests/pages.mjs`. Tests never send real emails or payments.
