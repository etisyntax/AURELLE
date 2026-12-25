import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { getScope, getStaffMenu } from "@/lib/data/staff";
import { DishSwitches } from "@/components/dash/DishSwitches";
import { KitchenSwitch } from "@/components/dash/StaffNav";

export const metadata: Metadata = { title: "Menu" };

export default async function Page({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  const sp = await searchParams;
  const profile = await requireRole(["staff", "admin"], "/staff/menu");
  const scope = await getScope(profile, sp.branch);
  // Sold out is per kitchen, so this screen always shows one kitchen.
  const branch = scope.branch ?? scope.branches[0];
  const { categories, items } = branch ? await getStaffMenu(branch.id) : { categories: [], items: [] };

  return (
    <main className="mx-auto max-w-[1100px] px-5 pb-16 pt-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-gold">{branch?.city.toUpperCase()}</p>
          <h1 className="mt-2 text-[40px] md:text-[48px]">Menu</h1>
        </div>
        {scope.canSwitch && branch && (
          <Suspense fallback={null}><KitchenSwitch branches={scope.branches} current={branch.slug} allowAll={false} /></Suspense>
        )}
      </div>
      <p className="mb-8 mt-3 max-w-prose text-sm text-ivory/65">
        Ran out of something? Switch it off and guests at {branch?.city ?? "this kitchen"} can&rsquo;t order it today. It comes back on by itself tomorrow morning.
      </p>
      {branch && <DishSwitches categories={categories} items={items} branch={branch.slug} />}
    </main>
  );
}
