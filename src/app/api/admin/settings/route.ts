import { allowedPayee } from "@/lib/payee";
import { readJson, assertSameOrigin } from "@/lib/security";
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
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await readJson(req);
    const parsed = eventSettingsUpdateSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload." },
        { status: 400 }
      );
    }

    const data = { ...parsed.data };
    const current = await prisma.eventSettings.findUniqueOrThrow({ where: { id: "main" } });
    const merged = { ...current, ...data };
    if (process.env.NODE_ENV === "production" && !allowedPayee(merged)) {
      return NextResponse.json({ error: "Recipient must match the deployment's approved UPI ID and name." }, { status: 400 });
    }
    if (merged.currency !== "INR" || Math.min(merged.individualFee,
        merged.feeMode === "PER_PERSON" ? merged.teamFeePerMember : merged.teamFeeFlat) <= 0 ||
        !Number.isFinite(Date.parse(merged.registrationDeadlineIso))) {
      return NextResponse.json({ error: "Check the deadline and positive INR fees." }, { status: 400 });
    }
    if (merged.minTeamSize > merged.maxTeamSize) {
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
    console.error("Settings PATCH error.");
    return NextResponse.json({ error: "Unable to save event settings." }, { status: 500 });
  }
}
