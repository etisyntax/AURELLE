import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { OrderFlow } from "@/components/order/OrderFlow";
import { getBranches, getDeliveryZones, getMenu, getOpeningHours } from "@/lib/data/public";
import { supabasePublic } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Order Online",
  description: "Order AURÉLLE for delivery or pickup in Lagos, Abuja and Port Harcourt. Pay on delivery or at pickup.",
};

export const revalidate = 300;

async function orderCutoff() {
  try {
    const { data } = await supabasePublic().from("restaurant_settings").select("order_cutoff_minutes").eq("id", 1).single();
    return data?.order_cutoff_minutes ?? 45;
  } catch { return 45; }
}

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function OrderPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const [branches, zones, hours, menu, cutoff] = await Promise.all([
    getBranches(), getDeliveryZones(), getOpeningHours(), getMenu(), orderCutoff(),
  ]);
  const branch = Array.isArray(sp.branch) ? sp.branch[0] : sp.branch;
  return (
    <>
      <SiteHeader />
      <section className="wrap pb-10 pt-14 md:pb-12 md:pt-20">
        <p className="eyebrow tracking-[0.3em] text-gold">Delivery and pickup</p>
        <h1 className="mt-4 font-display text-[52px] font-light leading-[0.95] md:text-[96px]">Order <em>online</em>.</h1>
      </section>
      <main className="wrap pb-40">
        <OrderFlow
          branches={branches} zones={zones} hours={hours} categories={menu.categories} items={menu.items}
          orderCutoff={cutoff} initialBranch={branch}
        />
      </main>
    </>
  );
}
