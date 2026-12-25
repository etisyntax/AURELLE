import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { supabaseServer } from "@/lib/supabase/server";
import { signOut } from "@/app/actions/auth";
import { Wordmark } from "@/components/layout/Logo";
import { StaffTabs, StaffBottomTabs } from "@/components/dash/StaffNav";

export const metadata: Metadata = { title: { default: "Team", template: "%s | AURÉLLE Team" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Second lock behind middleware: the server re-checks the role before rendering.
export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(["staff", "admin"], "/staff");
  const db = await supabaseServer();
  // RLS limits this to the person's own kitchen.
  const { count } = await db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending");
  const firstName = (profile.full_name ?? profile.email).split(/[ @]/)[0];

  return (
    <div className="min-h-svh pb-20 md:pb-0">
      <header className="sticky top-0 z-40 border-b border-ivory/10 bg-midnight/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-6 px-5 md:px-8">
          <Link href="/staff" className="flex items-baseline gap-3">
            <Wordmark className="text-[20px] tracking-[0.32em]" />
            <span className="text-[10px] tracking-[0.3em] text-gold">TEAM</span>
          </Link>
          <Suspense fallback={null}><StaffTabs liveOrders={count ?? 0} /></Suspense>
          <div className="flex items-center gap-4 text-sm">
            {profile.role === "admin" && <Link href="/admin" className="lnk hidden text-ivory/65 lg:inline">Admin</Link>}
            <span className="hidden text-ivory/65 sm:inline">{firstName}</span>
            <form action={signOut}>
              <button type="submit" className="press border border-ivory/20 px-3 py-1.5 text-xs text-ivory/80 hover:border-gold hover:text-gold">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      {children}
      <Suspense fallback={null}><StaffBottomTabs liveOrders={count ?? 0} /></Suspense>
    </div>
  );
}
