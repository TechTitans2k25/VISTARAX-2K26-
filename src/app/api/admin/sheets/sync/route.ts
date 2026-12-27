import { NextRequest, NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { syncAllRegistrationsToSheets } from "@/lib/google-sheets";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const result = await syncAllRegistrationsToSheets();
    if (result.synced) {
      await prisma.auditLog.create({
        data: {
          actorId: auth.session.userId,
          action: "GOOGLE_SHEETS_SYNC",
          targetType: "INTEGRATION",
          targetId: "google-sheets",
          details: result.message,
        },
      });
    }
    return NextResponse.json(result, { status: result.synced ? 200 : 400 });
  } catch (err) {
    const msg = "Google Sheets did not confirm the write. Check deployment, permissions and secrets.";
    return NextResponse.json({ synced: false, error: msg }, { status: 500 });
  }
}
