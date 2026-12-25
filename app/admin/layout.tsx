import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth/guards";
import { signOut } from "@/app/actions/auth";
import { Wordmark } from "@/components/layout/Logo";
import { AdminTabs, AdminBottomTabs } from "@/components/admin/AdminNav";
import { countOpenMessages } from "@/lib/data/admin";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | AURÉLLE Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// The admin's own menu: takings, team and menu prices. The day-to-day kitchen
// screens stay under /staff, one tap away.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(["admin"], "/admin");
  const firstName = (profile.full_name ?? profile.email).split(/[ @]/)[0];
  const unread = await countOpenMessages();

  return (
    <div className="min-h-svh pb-20 md:pb-0 print:pb-0">
      <header className="sticky top-0 z-40 border-b border-ivory/10 bg-midnight/95 backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-6 px-5 md:px-8">
          <Link href="/admin" className="flex items-baseline gap-3">
            <Wordmark className="text-[20px] tracking-[0.32em]" />
            <span className="text-[10px] tracking-[0.3em] text-gold">ADMIN</span>
          </Link>
          <AdminTabs unread={unread} />
          <div className="flex items-center gap-4 text-sm">
            <Link href="/staff/orders" className="lnk hidden text-ivory/65 lg:inline">Kitchen screens</Link>
            <span className="hidden text-ivory/65 sm:inline">{firstName}</span>
            <form action={signOut}>
              <button type="submit" className="press border border-ivory/20 px-3 py-1.5 text-xs text-ivory/80 hover:border-gold hover:text-gold">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      {children}
      <AdminBottomTabs unread={unread} />
    </div>
  );
}
