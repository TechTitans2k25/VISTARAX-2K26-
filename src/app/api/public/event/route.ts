import { NextResponse } from "next/server";
import { getPublicEventData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicEventData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Public event GET error:", err);
    return NextResponse.json({ error: "Failed to load event configuration." }, { status: 500 });
  }
}
