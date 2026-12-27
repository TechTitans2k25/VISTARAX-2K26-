export function formatCurrency(amount: number, currency = "INR"): string {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export const PAYMENT_STATUS_META: Record<
  string,
  { label: string; colorClass: string; bgClass: string; dotClass: string; description: string }
> = {
  PENDING_PAYMENT: {
    label: "Pending Payment",
    colorClass: "text-sky-300",
    bgClass: "bg-sky-500/15 border-sky-400/30",
    dotClass: "bg-sky-400",
    description: "Complete your UPI payment using the official QR code and submit your proof.",
  },
  PAYMENT_SUBMITTED: {
    label: "Payment Submitted",
    colorClass: "text-amber-300",
    bgClass: "bg-amber-500/15 border-amber-400/30",
    dotClass: "bg-amber-400",
    description: "Receipt received. Awaiting organizer manual verification against bank records.",
  },
  VERIFICATION_IN_PROGRESS: {
    label: "Verification in Progress",
    colorClass: "text-violet-300",
    bgClass: "bg-violet-500/15 border-violet-400/30",
    dotClass: "bg-violet-400",
    description: "Our team is actively validating your UTR transaction number right now.",
  },
  PAYMENT_APPROVED: {
    label: "Payment Approved",
    colorClass: "text-emerald-300",
    bgClass: "bg-emerald-500/15 border-emerald-400/30",
    dotClass: "bg-emerald-400",
    description: "Verified! Your seat and digital arena pass are officially confirmed.",
  },
  PAYMENT_REJECTED: {
    label: "Payment Rejected",
    colorClass: "text-rose-300",
    bgClass: "bg-rose-500/15 border-rose-400/30",
    dotClass: "bg-rose-400",
    description: "Verification failed. Review the organizer note below and submit a valid proof.",
  },
};

export const REGISTRATION_STATUS_META: Record<string, { label: string; className: string }> = {
  REGISTERED: { label: "Registered", className: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30" },
  CONFIRMED: { label: "Confirmed", className: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30" },
  WAITLISTED: { label: "Waitlisted", className: "bg-amber-500/15 text-amber-300 border-amber-400/30" },
  CANCELLED: { label: "Cancelled", className: "bg-rose-500/15 text-rose-300 border-rose-400/30" },
};

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatShortDate(iso: string | Date | null | undefined): string {
  if (!iso) return "TBA";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "TBA";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
