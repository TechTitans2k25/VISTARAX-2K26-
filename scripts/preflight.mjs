// Fail before the production listener starts. Never print configuration values.
import { accessSync, constants, mkdirSync } from "node:fs";
import { resolve, sep } from "node:path";
const e=process.env;
const invalid=[];
function requireValue(ok,name){if(!ok) invalid.push(name);}
function validOrigin(){
  try {
    const url=new URL(e.APP_ORIGIN);
    return url.origin===e.APP_ORIGIN && url.protocol==="https:";
  } catch { return false; }
}
const key = /^[0-9a-f]{64}$/i;
requireValue(validOrigin(),"APP_ORIGIN (HTTPS without trailing slash)");
requireValue(key.test(e.SESSION_SECRET),"SESSION_SECRET");
requireValue(/^file:.+/.test(e.DATABASE_URL||"") && !e.DATABASE_URL.includes(":memory:"),"DATABASE_URL");
requireValue(e.TURNSTILE_SECRET_KEY && e.TURNSTILE_SITE_KEY &&
   !/^[123]x0{10}/.test(e.TURNSTILE_SECRET_KEY) && !/^[123]x0{10}/.test(e.TURNSTILE_SITE_KEY),"Turnstile production keys");
requireValue(/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,40}$/.test(e.OFFICIAL_UPI_ID||"") &&
   e.OFFICIAL_UPI_NAME && key.test(e.OFFICIAL_QR_SHA256),"approved UPI ID, name and QR fingerprint");
if (e.GOOGLE_APPS_SCRIPT_WEBHOOK_URL) {
  requireValue(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(e.GOOGLE_APPS_SCRIPT_WEBHOOK_URL),"Apps Script deployment");
  requireValue(key.test(e.GOOGLE_SHEETS_WEBHOOK_SECRET) && e.GOOGLE_SHEETS_WEBHOOK_SECRET !== e.SESSION_SECRET,"independent webhook signing key");
} else {
  requireValue(e.GOOGLE_SERVICE_ACCOUNT_EMAIL && e.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,"Google Sheets credentials or webhook");
}
requireValue(/^[\w-]{15,}$/.test(e.GOOGLE_SHEETS_SPREADSHEET_ID||""),"Google spreadsheet ID");
const storage = resolve(e.PRIVATE_STORAGE_DIR || "storage");
requireValue(!(storage+sep).startsWith(resolve("public")+sep),"private upload path");
if (invalid.length) {
  console.error("Production configuration incomplete. Check " + invalid.join(", "));
  process.exit(1);
}
mkdirSync(storage,{recursive:true,mode:0o700});
accessSync(storage,constants.R_OK | constants.W_OK);
if (e.TRUST_PROXY!=="true") console.warn("Shared client limits in use. Configure a trusted reverse proxy for public deployment.");
console.log("Static configuration passed. Verify the recipient, database, Turnstile and private Sheet before opening registrations.");
