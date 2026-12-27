import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { sanitizeCsvCell } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const format = (req.nextUrl.searchParams.get("format") || "csv").toLowerCase();
  const rows = await prisma.registration.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      participant: true,
      track: { select: { title: true } },
      team: { include: { members: { orderBy: [{ isLeader: "desc" }] } } },
      payment: true,
    },
  });

  const headers = [
    "Registration ID",
    "Type",
    "Team Name",
    "Team Size",
    "Leader / Name",
    "Email",
    "Mobile",
    "College",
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
    "Registered At",
  ];

  const dataRows = rows.map((r) => [
    r.registrationCode,
    r.participationType,
    r.team?.name || "",
    r.teamSize,
    r.participant.fullName,
    r.participant.email,
    r.participant.mobile,
    r.participant.college,
    r.participant.department,
    r.participant.yearOfStudy,
    r.participant.city,
    r.participant.country,
    r.track.title,
    r.team ? r.team.members.map((m) => `${m.fullName} <${m.email}>`).join(" | ") : r.participant.fullName,
    r.payment?.amountExpected ?? r.totalFee,
    r.payment?.status === "PAYMENT_APPROVED" ? r.payment.amountPaid ?? "" : "",
    r.currency,
    r.payment?.utrNumber ?? "",
    r.payment?.status ?? "PENDING_PAYMENT",
    r.status,
    r.payment?.rejectionReason ?? "",
    r.createdAt.toISOString(),
  ]);

  if (format === "xlsx") {
    const wb = new ExcelJS.Workbook();
    wb.creator = "VISTARAX Registration Platform";
    const sheet = wb.addWorksheet("Registrations");
    sheet.addRow(headers);
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
    for (const row of dataRows) {
      sheet.addRow(row.map((cell) => (typeof cell === "number" ? cell : sanitizeCsvCell(cell).replace(/^"|"$/g, ""))));
    }
    sheet.columns.forEach((col) => {
      col.width = 20;
    });
    const buffer = await wb.xlsx.writeBuffer();
    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="hackathon-registrations-${new Date().toISOString().slice(0, 10)}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  }

  // Default: CSV with Excel formula-injection protection
  const csvLines = [
    headers.map(sanitizeCsvCell).join(","),
    ...dataRows.map((row) => row.map(sanitizeCsvCell).join(",")),
  ];
  const csvContent = "\uFEFF" + csvLines.join("\r\n");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="hackathon-registrations-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
