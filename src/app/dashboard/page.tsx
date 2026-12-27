import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ParticipantDashboard } from "@/components/ParticipantDashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return <ParticipantDashboard />;
}
