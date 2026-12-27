import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { getGoogleSheetsStatus } from "@/lib/google-sheets";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const settings = await prisma.eventSettings.findUnique({
    where: { id: "main" },
    select: { sheetsLastSyncAt: true, sheetsSpreadsheetId: true },
  });

  return NextResponse.json({
    ...getGoogleSheetsStatus(),
    lastSyncAt: settings?.sheetsLastSyncAt?.toISOString() ?? null,
    spreadsheetId: settings?.sheetsSpreadsheetId || process.env.GOOGLE_SHEETS_SPREADSHEET_ID || null,
  });
}
