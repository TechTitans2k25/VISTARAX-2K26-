import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getSession } from "@/lib/auth";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "ADMIN") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#04050a] px-4 text-center">
        <div className="glass-panel-strong max-w-md rounded-3xl p-8">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-400" />
          <h1 className="mt-4 font-display text-2xl font-bold text-white">403 — Access Denied</h1>
          <p className="mt-2 text-sm text-slate-300">
            This portal is strictly restricted to event administrators. Your account ({session.email}) has participant-level permissions.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/dashboard" className="rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950">
              Participant Dashboard
            </Link>
            <Link href="/" className="rounded-xl border border-white/15 px-5 py-2.5 text-sm text-white">
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <AdminDashboard adminName={session.fullName} />;
}
