import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/guards";
import { getAdminMenu } from "@/lib/data/admin";
import { MenuEditor } from "@/components/admin/MenuEditor";

export const metadata: Metadata = { title: "Menu" };

export default async function Page() {
  await requireRole(["admin"], "/admin/menu");
  const { categories, items } = await getAdminMenu();

  return (
    <main className="mx-auto max-w-[1100px] px-5 pb-16 pt-8 md:px-8">
      <p className="text-[10px] tracking-[0.3em] text-gold">ALL KITCHENS</p>
      <h1 className="mt-2 text-[40px] md:text-[48px]">Menu and prices</h1>
      <p className="mb-8 mt-3 max-w-prose text-sm text-ivory/65">
        Prices apply to all three kitchens and show on the site straight away. Orders already placed keep the price they were placed at.
        Switching a dish off the menu hides it everywhere; for a dish that has just run out, kitchens use Sold out instead.
      </p>
      <MenuEditor categories={categories} items={items} />
    </main>
  );
}
