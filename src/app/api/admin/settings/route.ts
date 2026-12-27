import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { eventSettingsUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const settings = await prisma.eventSettings.findUnique({ where: { id: "main" } });
  if (!settings) {
    return NextResponse.json({ error: "Settings record missing." }, { status: 404 });
  }
  return NextResponse.json({
    settings: {
      ...settings,
      hasOfficialQr: Boolean(settings.officialQrStorageKey),
      officialQrStorageKey: undefined,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = eventSettingsUpdateSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload." },
        { status: 400 }
      );
    }

    const data = { ...parsed.data };
    if (data.minTeamSize !== undefined && data.maxTeamSize !== undefined && data.minTeamSize > data.maxTeamSize) {
      return NextResponse.json(
        { error: "Minimum team size cannot exceed maximum team size." },
        { status: 400 }
      );
    }

    const updated = await prisma.eventSettings.update({
      where: { id: "main" },
      data: {
        ...data,
        upiId: data.upiId === "" ? null : data.upiId,
        upiAccountName: data.upiAccountName === "" ? null : data.upiAccountName,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: auth.session.userId,
        action: "SETTINGS_UPDATED",
        targetType: "EVENT_SETTINGS",
        targetId: "main",
        details: `Updated fields: ${Object.keys(data).join(", ")}`,
      },
    });

    return NextResponse.json({
      settings: {
        ...updated,
        hasOfficialQr: Boolean(updated.officialQrStorageKey),
        officialQrStorageKey: undefined,
      },
    });
  } catch (err) {
    console.error("Settings PATCH error:", err);
    return NextResponse.json({ error: "Unable to save event settings." }, { status: 500 });
  }
}
