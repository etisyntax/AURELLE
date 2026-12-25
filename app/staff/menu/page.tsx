import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/guards";
import { getStaffMenu } from "@/lib/data/staff";
import { DishSwitches } from "@/components/dash/DishSwitches";

export const metadata: Metadata = { title: "Menu" };

export default async function Page() {
  await requireRole(["staff", "admin"], "/staff/menu");
  const { categories, items } = await getStaffMenu();

  return (
    <main className="mx-auto max-w-[1100px] px-5 pb-16 pt-8 md:px-8">
      <p className="text-[10px] tracking-[0.3em] text-gold">ALL KITCHENS</p>
      <h1 className="mt-2 text-[40px] md:text-[48px]">Menu</h1>
      <p className="mb-8 mt-3 max-w-prose text-sm text-ivory/65">
        Ran out of something? Switch it off and guests can&rsquo;t order it until you switch it back on. Prices are changed by the admin.
      </p>
      <DishSwitches categories={categories} items={items} />
    </main>
  );
}
