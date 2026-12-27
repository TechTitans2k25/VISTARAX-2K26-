import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const [registrations, tracks, payments, auditLogs] = await Promise.all([
    prisma.registration.findMany({
      include: {
        track: { select: { title: true, accentColor: true } },
        payment: { select: { status: true, amountExpected: true, amountPaid: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.hackathonTrack.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, title: true, accentColor: true },
    }),
    prisma.payment.findMany({
      select: { status: true, amountExpected: true, amountPaid: true },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { actor: { select: { fullName: true, email: true } } },
    }),
  ]);

  const totalRegistrations = registrations.length;
  const individualCount = registrations.filter((r) => r.participationType === "INDIVIDUAL").length;
  const teamCount = registrations.filter((r) => r.participationType === "TEAM").length;
  const totalParticipantsHeadcount = registrations.reduce((acc, r) => acc + r.teamSize, 0);

  const paymentCounts: Record<string, number> = {
    PENDING_PAYMENT: 0,
    PAYMENT_SUBMITTED: 0,
    VERIFICATION_IN_PROGRESS: 0,
    PAYMENT_APPROVED: 0,
    PAYMENT_REJECTED: 0,
  };
  let verifiedRevenue = 0;
  let pendingVerificationAmount = 0;

  for (const p of payments) {
    paymentCounts[p.status] = (paymentCounts[p.status] || 0) + 1;
    if (p.status === "PAYMENT_APPROVED") {
      verifiedRevenue += p.amountPaid ?? p.amountExpected;
    } else if (p.status === "PAYMENT_SUBMITTED" || p.status === "VERIFICATION_IN_PROGRESS") {
      pendingVerificationAmount += p.amountPaid ?? p.amountExpected;
    }
  }

  const trackMap = new Map<string, { name: string; count: number; color: string }>();
  for (const t of tracks) {
    trackMap.set(t.title, { name: t.title, count: 0, color: t.accentColor });
  }
  for (const r of registrations) {
    const entry = trackMap.get(r.track.title);
    if (entry) {
      entry.count += 1;
    } else {
      trackMap.set(r.track.title, { name: r.track.title, count: 1, color: r.track.accentColor });
    }
  }

  const dailyMap = new Map<string, number>();
  for (const r of registrations) {
    const key = r.createdAt.toISOString().slice(0, 10);
    dailyMap.set(key, (dailyMap.get(key) || 0) + 1);
  }
  const dailyTrend = Array.from(dailyMap.entries()).map(([date, count]) => ({ date, count }));

  return NextResponse.json({
    kpis: {
      totalRegistrations,
      totalParticipantsHeadcount,
      individualCount,
      teamCount,
      verifiedRevenue,
      pendingVerificationAmount,
      pendingReviewCount:
        (paymentCounts.PAYMENT_SUBMITTED || 0) + (paymentCounts.VERIFICATION_IN_PROGRESS || 0),
      approvedCount: paymentCounts.PAYMENT_APPROVED || 0,
      rejectedCount: paymentCounts.PAYMENT_REJECTED || 0,
      pendingPaymentCount: paymentCounts.PENDING_PAYMENT || 0,
    },
    charts: {
      byTrack: Array.from(trackMap.values()),
      byPaymentStatus: [
        { key: "PAYMENT_APPROVED", name: "Approved", value: paymentCounts.PAYMENT_APPROVED || 0, color: "#10B981" },
        { key: "PAYMENT_SUBMITTED", name: "Submitted", value: paymentCounts.PAYMENT_SUBMITTED || 0, color: "#F59E0B" },
        { key: "VERIFICATION_IN_PROGRESS", name: "In Progress", value: paymentCounts.VERIFICATION_IN_PROGRESS || 0, color: "#8B5CF6" },
        { key: "PENDING_PAYMENT", name: "Pending", value: paymentCounts.PENDING_PAYMENT || 0, color: "#38BDF8" },
        { key: "PAYMENT_REJECTED", name: "Rejected", value: paymentCounts.PAYMENT_REJECTED || 0, color: "#F43F5E" },
      ],
      dailyTrend,
    },
    auditLogs,
  });
}
