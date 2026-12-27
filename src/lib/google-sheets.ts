import crypto from "node:crypto";
import { prisma } from "./prisma";
import { sanitizeCsvCell } from "./validation";

export type SheetSyncMode = "APPS_SCRIPT_WEBHOOK" | "SERVICE_ACCOUNT_API" | "DISABLED";

export interface SheetRowPayload {
  registrationCode: string;
  participationType: string;
  teamName: string;
  teamSize: number;
  leaderName: string;
  email: string;
  mobile: string;
  college: string;
  department: string;
  yearOfStudy: string;
  city: string;
  country: string;
  track: string;
  membersSummary: string;
  feeExpected: number;
  amountPaid: number | string;
  currency: string;
  utrNumber: string;
  paymentStatus: string;
  registrationStatus: string;
  rejectionReason: string;
  proofCount: number;
  updatedAt: string;
}

const SHEET_HEADERS = [
  "Registration ID",
  "Type",
  "Team Name",
  "Team Size",
  "Leader / Participant Name",
  "Email",
  "Mobile",
  "College / University",
  "Department",
  "Year",
  "City",
  "Country",
  "Track",
  "Team Members",
  "Fee Expected",
  "Amount Paid",
  "Currency",
  "UTR Number",
  "Payment Status",
  "Registration Status",
  "Rejection Reason",
  "Proof Count",
  "Last Updated",
];

function cleanSheetValue(val: unknown): string | number {
  if (typeof val === "number") return val;
  // Prevent Google Sheets formula injection (=, +, -, @)
  return sanitizeCsvCell(val).replace(/^"|"$/g, "");
}

export function getGoogleSheetsStatus(): {
  configured: boolean;
  mode: SheetSyncMode;
  hasSpreadsheetId: boolean;
} {
  if (process.env.GOOGLE_APPS_SCRIPT_WEBHOOK_URL?.startsWith("https://")) {
    return { configured: true, mode: "APPS_SCRIPT_WEBHOOK", hasSpreadsheetId: Boolean(process.env.GOOGLE_SHEETS_SPREADSHEET_ID) };
  }
  if (
    process.env.GOOGLE_SHEETS_SPREADSHEET_ID &&
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
  ) {
    return { configured: true, mode: "SERVICE_ACCOUNT_API", hasSpreadsheetId: true };
  }
  return { configured: false, mode: "DISABLED", hasSpreadsheetId: Boolean(process.env.GOOGLE_SHEETS_SPREADSHEET_ID) };
}

function toRowPayload(reg: {
  registrationCode: string;
  participationType: string;
  teamNameSnapshot: string | null;
  teamSize: number;
  totalFee: number;
  currency: string;
  status: string;
  updatedAt: Date;
  participant: {
    fullName: string;
    email: string;
    mobile: string;
    college: string;
    department: string;
    yearOfStudy: string;
    city: string;
    country: string;
  };
  track: { title: string };
  team: { name: string; members: Array<{ fullName: string; email: string }> } | null;
  payment: {
    amountExpected: number;
    amountPaid: number | null;
    utrNumber: string | null;
    status: string;
    rejectionReason: string | null;
    proofs: Array<{ id: string }>;
  } | null;
}): SheetRowPayload {
  return {
    registrationCode: reg.registrationCode,
    participationType: reg.participationType,
    teamName: reg.team?.name || reg.teamNameSnapshot || "",
    teamSize: reg.teamSize,
    leaderName: reg.participant.fullName,
    email: reg.participant.email,
    mobile: reg.participant.mobile,
    college: reg.participant.college,
    department: reg.participant.department,
    yearOfStudy: reg.participant.yearOfStudy,
    city: reg.participant.city,
    country: reg.participant.country,
    track: reg.track.title,
    membersSummary: reg.team
      ? reg.team.members.map((m) => `${m.fullName} <${m.email}>`).join(" | ")
      : reg.participant.fullName,
    feeExpected: reg.payment?.amountExpected ?? reg.totalFee,
    amountPaid: reg.payment?.amountPaid ?? "",
    currency: reg.currency,
    utrNumber: reg.payment?.utrNumber ?? "",
    paymentStatus: reg.payment?.status ?? "PENDING_PAYMENT",
    registrationStatus: reg.status,
    rejectionReason: reg.payment?.rejectionReason ?? "",
    proofCount: reg.payment?.proofs?.length ?? 0,
    updatedAt: reg.updatedAt.toISOString(),
  };
}

function rowToArray(r: SheetRowPayload): Array<string | number> {
  return [
    r.registrationCode,
    r.participationType,
    r.teamName,
    r.teamSize,
    r.leaderName,
    r.email,
    r.mobile,
    r.college,
    r.department,
    r.yearOfStudy,
    r.city,
    r.country,
    r.track,
    r.membersSummary,
    r.feeExpected,
    r.amountPaid,
    r.currency,
    r.utrNumber,
    r.paymentStatus,
    r.registrationStatus,
    r.rejectionReason,
    r.proofCount,
    r.updatedAt,
  ].map(cleanSheetValue);
}

/**
 * Pure Node crypto RS256 JWT token exchange for Google Sheets API v4 (zero extra dependencies!).
 */
async function getServiceAccountAccessToken(): Promise<string> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const rawKey = (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || "").replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claim = Buffer.from(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  ).toString("base64url");

  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const signature = signer.sign(rawKey, "base64url");
  const assertion = `${header}.${claim}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`Google OAuth token exchange failed (${tokenRes.status})`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token: string };
  return tokenJson.access_token;
}

async function sendViaWebhook(action: "UPSERT_ROW" | "SYNC_ALL", rows: SheetRowPayload[]): Promise<void> {
  const webhookUrl = process.env.GOOGLE_APPS_SCRIPT_WEBHOOK_URL!;
  const secret = process.env.GOOGLE_SHEETS_WEBHOOK_SECRET || "";
  const body = JSON.stringify({
    action,
    secret,
    headers: SHEET_HEADERS,
    rows,
    values: rows.map(rowToArray),
    syncedAt: new Date().toISOString(),
  });
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    redirect: "follow",
  });
  if (!res.ok) {
    throw new Error(`Apps Script webhook failed with HTTP ${res.status}`);
  }
}

async function sendAllViaSheetsApi(rows: SheetRowPayload[]): Promise<void> {
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID!;
  const token = await getServiceAccountAccessToken();
  const range = encodeURIComponent("Registrations!A1:W");

  const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}:clear`;
  await fetch(clearUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });

  const putUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent("Registrations!A1")}?valueInputOption=RAW`;
  const putRes = await fetch(putUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      values: [SHEET_HEADERS, ...rows.map(rowToArray)],
    }),
  });
  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`Google Sheets API write failed (${putRes.status}): ${errText.slice(0, 200)}`);
  }
}

export async function syncAllRegistrationsToSheets(): Promise<{
  synced: boolean;
  mode: SheetSyncMode;
  count: number;
  message: string;
}> {
  const status = getGoogleSheetsStatus();
  if (!status.configured) {
    return {
      synced: false,
      mode: "DISABLED",
      count: 0,
      message: "Google Sheets sync is not configured yet. Add GOOGLE_APPS_SCRIPT_WEBHOOK_URL or Service Account keys in .env (see google-sheets/Code.gs).",
    };
  }

  const all = await prisma.registration.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      participant: true,
      track: { select: { title: true } },
      team: { include: { members: { orderBy: [{ isLeader: "desc" }] } } },
      payment: { include: { proofs: { select: { id: true } } } },
    },
  });

  const rows = all.map(toRowPayload);

  if (status.mode === "APPS_SCRIPT_WEBHOOK") {
    await sendViaWebhook("SYNC_ALL", rows);
  } else {
    await sendAllViaSheetsApi(rows);
  }

  await prisma.eventSettings.update({
    where: { id: "main" },
    data: { sheetsLastSyncAt: new Date() },
  });

  return {
    synced: true,
    mode: status.mode,
    count: rows.length,
    message: `Synced ${rows.length} registration(s) to Google Sheets via ${status.mode}.`,
  };
}

/**
 * Fire-and-forget async sync so user registration/payment API speed is never degraded.
 */
export function triggerSingleRegistrationSyncAsync(registrationCode: string): void {
  const status = getGoogleSheetsStatus();
  if (!status.configured) return;

  void (async () => {
    try {
      const reg = await prisma.registration.findUnique({
        where: { registrationCode },
        include: {
          participant: true,
          track: { select: { title: true } },
          team: { include: { members: { orderBy: [{ isLeader: "desc" }] } } },
          payment: { include: { proofs: { select: { id: true } } } },
        },
      });
      if (!reg) return;
      const payload = toRowPayload(reg);
      if (status.mode === "APPS_SCRIPT_WEBHOOK") {
        await sendViaWebhook("UPSERT_ROW", [payload]);
        await prisma.eventSettings.update({
          where: { id: "main" },
          data: { sheetsLastSyncAt: new Date() },
        });
      } else {
        await syncAllRegistrationsToSheets();
      }
    } catch (err) {
      console.error("[GoogleSheets] Background sync warning:", err);
    }
  })();
}
