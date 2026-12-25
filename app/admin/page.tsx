import Link from "next/link";
import { requireRole } from "@/lib/auth/guards";
import { signOut } from "@/app/actions/auth";

// Holding page until the admin dashboard is built. The team screens already work for admins.
export default async function Page() {
  const profile = await requireRole(["admin"], "/admin");
  return (
    <main className="mx-auto flex min-h-[80svh] max-w-3xl flex-col justify-center px-6 py-24">
      <p className="text-[10px] tracking-[0.3em] text-gold">ADMIN</p>
      <h1 className="mt-4 text-[44px]">Hello, {(profile.full_name ?? profile.email).split(/[ @]/)[0]}.</h1>
      <p className="mt-4 max-w-prose text-ivory/70">Reports, staff invites and menu prices arrive with the admin dashboard. Until then, run all three kitchens from the team screens.</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/staff/orders" className="btn-gold">Orders</Link>
        <Link href="/staff" className="btn-line">Bookings</Link>
        <Link href="/staff/menu" className="btn-line">Menu</Link>
      </div>
      <form action={signOut} className="mt-10"><button className="lnk text-sm text-ivory/60">Sign out</button></form>
    </main>
  );
}
