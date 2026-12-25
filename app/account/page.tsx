import Link from "next/link";
import { requireRole } from "@/lib/auth/guards";
import { signOut } from "@/app/actions/auth";

// Holding page until the guest account (bookings and order history) is built.
export default async function Page() {
  const profile = await requireRole(["customer", "staff", "admin"], "/account");
  return (
    <main className="mx-auto flex min-h-[80svh] max-w-3xl flex-col justify-center px-6 py-24">
      <p className="text-[10px] tracking-[0.3em] text-gold">YOUR ACCOUNT</p>
      <h1 className="mt-4 text-[44px]">Welcome, {(profile.full_name ?? profile.email).split(/[ @]/)[0]}.</h1>
      <p className="mt-4 max-w-prose text-ivory/70">Your bookings and orders will show here soon. Every confirmation also carries a tracking link.</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/reservations" className="btn-gold">Book a table</Link>
        <Link href="/order" className="btn-line">Order online</Link>
      </div>
      <form action={signOut} className="mt-10"><button className="lnk text-sm text-ivory/60">Sign out</button></form>
    </main>
  );
}
