import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MenuBrowser } from "@/components/menu/MenuBrowser";
import { getMenu } from "@/lib/data/public";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Menu",
  description: "The AURÉLLE menu: starters, mains, Nigerian signatures, seafood, desserts and drinks, served in Lagos, Abuja and Port Harcourt.",
};

export default async function MenuPage() {
  const { categories, items } = await getMenu();
  return (
    <>
      <SiteHeader active="Menu" />
      <section className="wrap pb-10 pt-16 text-center md:pb-16 md:pt-[100px]">
        <div className="eyebrow inline-flex items-center gap-3.5 text-gold">
          <span aria-hidden className="h-px w-6 bg-gold" />LAGOS · ABUJA · PORT HARCOURT<span aria-hidden className="h-px w-6 bg-gold" />
        </div>
        <h1 className="mt-[22px] font-display text-[56px] font-light leading-[0.95] md:text-[108px]">The <em>Menu</em></h1>
        <p className="mx-auto mt-5 max-w-[420px] text-taupe">Seasonal, and served at every branch.</p>
      </section>
      <MenuBrowser categories={categories} items={items} />
    </>
  );
}
