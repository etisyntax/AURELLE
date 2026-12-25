import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { getScope, getOrders } from "@/lib/data/staff";
import { OrdersBoard } from "@/components/dash/OrdersBoard";
import { KitchenSwitch } from "@/components/dash/StaffNav";
import { LiveRefresh } from "@/components/dash/LiveRefresh";

export const metadata: Metadata = { title: "Orders" };

export default async function Page({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  const sp = await searchParams;
  const profile = await requireRole(["staff", "admin"], "/staff/orders");
  const scope = await getScope(profile, sp.branch);
  const orders = await getOrders(scope.branch?.id ?? null);

  return (
    <main className="mx-auto max-w-[1400px] px-5 pb-16 pt-8 md:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-gold">{scope.branch ? scope.branch.city.toUpperCase() : "ALL KITCHENS"}</p>
          <h1 className="mt-2 text-[40px] md:text-[48px]">Orders</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <LiveRefresh tables={["orders"]} pollSeconds={20} />
          {scope.canSwitch && (
            <Suspense fallback={null}><KitchenSwitch branches={scope.branches} current={scope.branch?.slug ?? null} /></Suspense>
          )}
        </div>
      </div>
      <OrdersBoard orders={orders} showBranch={!scope.branch} />
    </main>
  );
}
