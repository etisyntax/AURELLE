import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/guards";
import { homeFor } from "@/lib/auth/roles";
import { getMyBookings, getMyOrders } from "@/lib/data/account";
import { supabaseServer } from "@/lib/supabase/server";
import { lagosNow } from "@/lib/hours";
import { signOut } from "@/app/actions/auth";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { AccountTabs } from "@/components/account/AccountTabs";

export const metadata: Metadata = { title: "Your account", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Page() {
  const profile = await requireRole(["customer", "staff", "admin"], "/account");
  // The Account link is the same for everyone, so team members are sent on to
  // their own screens: staff to the kitchen, admins to the dashboard.
  if (profile.role !== "customer") redirect(homeFor(profile.role));
  const db = await supabaseServer();
  const [bookings, orders, { data: extra }] = await Promise.all([
    getMyBookings(profile.id),
    getMyOrders(profile.id),
    db.from("profiles").select("phone").eq("id", profile.id).maybeSingle(),
  ]);

  const now = lagosNow();
  const hour = now.getUTCHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const first = (profile.full_name ?? "").split(" ")[0];

  return (
    <>
      <SiteHeader />
      <section className="wrap pb-8 pt-14 md:pt-20">
        <p className="eyebrow tracking-[0.3em] text-gold">Your account</p>
        <h1 className="mt-4 font-display text-[44px] font-light leading-[0.95] md:text-[72px]">{greeting}{first ? `, ${first}` : ""}.</h1>
        <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-ivory/60">
          <span>{profile.email}</span>
          <form action={signOut}><button type="submit" className="lnk text-ivory/80">Sign out</button></form>
        </div>
      </section>
      <main className="wrap pb-32 md:pb-40">
        <AccountTabs
          bookings={bookings}
          orders={orders}
          me={{ name: profile.full_name ?? "", email: profile.email, phone: extra?.phone ?? "" }}
          today={now.toISOString().slice(0, 10)}
          nowMin={hour * 60 + now.getUTCMinutes()}
        />
      </main>
    </>
  );
}
