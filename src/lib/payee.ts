import { createHash } from "node:crypto";
import { readPrivateImage } from "./storage";

type Payee = {
  upiId: string | null;
  upiAccountName: string | null;
  officialQrStorageKey: string | null;
  officialQrSha256: string | null;
};

export function allowedQr(hash: string | null) {
  const pin = process.env.OFFICIAL_QR_SHA256?.toLowerCase();
  return !!hash && /^[0-9a-f]{64}$/.test(hash) &&
    (pin ? hash === pin : process.env.NODE_ENV !== "production");
}

export function allowedPayee(settings: Pick<Payee, "upiId" | "upiAccountName">) {
  if (!settings.upiAccountName || !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,40}$/.test(settings.upiId || "")) return false;
  if (process.env.NODE_ENV !== "production" && !process.env.OFFICIAL_UPI_ID) return true;
  return settings.upiId === process.env.OFFICIAL_UPI_ID &&
    settings.upiAccountName === process.env.OFFICIAL_UPI_NAME;
}

export async function verifiedQr(settings: Payee | null) {
  if (!settings?.officialQrStorageKey || !allowedPayee(settings) || !allowedQr(settings.officialQrSha256)) return null;
  const bytes = await readPrivateImage("qr", settings.officialQrStorageKey);
  return bytes && createHash("sha256").update(bytes).digest("hex") === settings.officialQrSha256 ? bytes : null;
}

export const instructions = "Check the recipient name and UPI ID in your banking app before paying. Stop if either differs. Pay the exact amount once. Submit your 12-digit UPI reference and a cropped receipt. Hide balances, account numbers and unrelated transactions. Never share a PIN or OTP.";
