"use client";

import { Photo } from "@/components/ui/Photo";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { useCart } from "@/components/cart/CartProvider";
import { PlateIcon } from "@/components/ui/icons";
import { formatNaira } from "@/lib/money";
import type { MenuCategory, MenuItem } from "@/lib/data/public";

const NOTES: Record<string, string> = {
  starters: "To open the evening",
  "main-courses": "Contemporary plates",
  "nigerian-signature": "Familiar, reconsidered",
  seafood: "From the Atlantic",
  desserts: "A slow, sweet close",
  drinks: "Cocktails, wine and alcohol free",
};

function meta(item: MenuItem, catSlug: string) {
  return item.dietary.length ? item.dietary.join(" · ") : catSlug === "drinks" ? "Bar" : "Kitchen";
}

export function MenuBrowser({ categories, items }: { categories: MenuCategory[]; items: MenuItem[] }) {
  const cart = useCart();
  const [tab, setTab] = useState<string>(categories[0]?.slug ?? "all");
  const [selId, setSelId] = useState<string | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const groups = useMemo(
    () => categories
      .filter((c) => tab === "all" || c.slug === tab)
      .map((c) => ({ ...c, items: items.filter((i) => i.category_id === c.id).sort((a, b) => a.sort_order - b.sort_order) }))
      .filter((g) => g.items.length),
    [categories, items, tab],
  );
  const sel = selId ? items.find((i) => i.id === selId) : undefined;
  const selCat = sel ? catById.get(sel.category_id) : undefined;

  // Close the dish panel with Escape and stop the page scrolling behind it.
  useEffect(() => {
    if (!sel) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelId(null);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [sel]);

  function pick(slug: string, el: HTMLButtonElement) {
    setTab(slug);
    el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    const top = tabsRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > 1) tabsRef.current?.parentElement?.scrollIntoView({ behavior: "smooth" });
  }

  const addItem = (i: MenuItem) => cart.add({ id: i.id, name: i.name, price_kobo: i.price_kobo });
  const tabs = [{ slug: "all", name: "All" }, ...categories];

  return (
    <>
      <nav aria-label="Menu categories" className="sticky top-0 z-20 border-y border-ivory/10 bg-midnight/95 backdrop-blur-sm">
        <div ref={tabsRef} className="wrap no-scrollbar flex gap-[34px] overflow-x-auto whitespace-nowrap md:justify-center">
          {tabs.map((t) => (
            <button
              key={t.slug} type="button" aria-pressed={tab === t.slug} onClick={(e) => pick(t.slug, e.currentTarget)}
              className={clsx(
                "min-h-12 flex-none border-b pb-[18px] pt-5 text-[11px] uppercase tracking-[0.24em] transition-colors",
                tab === t.slug ? "border-gold text-ivory" : "border-transparent text-taupe hover:text-ivory",
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
      </nav>

      <main className="wrap pb-40 pt-6">
        {groups.length === 0 && (
          <p className="py-24 text-center text-taupe">The menu is being refreshed. Please check back shortly.</p>
        )}
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`cat-${g.slug}`} className="pt-[72px]">
            <div className="flex flex-wrap items-baseline justify-between gap-5 border-b border-gold/40 pb-[22px]">
              <h2 id={`cat-${g.slug}`} className="font-display text-5xl font-light leading-none">{g.name}</h2>
              <span className="text-[13px] text-taupe">{NOTES[g.slug] ?? g.description}</span>
            </div>
            <div className="grid md:grid-cols-2 md:gap-x-14">
              {g.items.map((i) => {
                const q = cart.qtyOf(i.id);
                return (
                  <div key={i.id} className={clsx("grid grid-cols-[60px_1fr_auto] items-start gap-3.5 border-b border-ivory/10 py-6 transition-colors hover:bg-ivory/[0.03] md:grid-cols-[84px_1fr_auto] md:gap-[18px]", !i.is_available && "opacity-55")}>
                    <button type="button" onClick={() => setSelId(i.id)} aria-label={`View ${i.name}`} className="relative flex h-[60px] w-[60px] items-center justify-center overflow-hidden bg-[#1d1713] md:h-[84px] md:w-[84px]">
                      {i.image_path ? <Photo src={i.image_path} alt="" fill sizes="84px" className="object-cover" /> : <PlateIcon />}
                    </button>
                    <button type="button" onClick={() => setSelId(i.id)} className="min-w-0 text-left">
                      <span className="flex flex-wrap items-center gap-2.5">
                        <span className="font-display text-[25px] leading-[1.15]">{i.name}</span>
                        {i.is_signature && <span className="text-[9px] tracking-[0.24em] text-gold">SIGNATURE</span>}
                      </span>
                      <span className="mt-1.5 block text-sm leading-normal text-taupe">{i.description}</span>
                      <span className="mt-2 block text-[11px] uppercase tracking-[0.14em] text-taupe">{meta(i, g.slug)}</span>
                    </button>
                    <div className="flex flex-col items-end gap-3">
                      <span className="whitespace-nowrap text-[15px] font-medium tabular-nums">{formatNaira(i.price_kobo)}</span>
                      {i.is_available ? (
                        <button type="button" onClick={() => addItem(i)} aria-label={`Add ${i.name} to order`}
                          className="h-11 min-w-11 border border-ivory/30 px-3 text-[13px] transition-colors hover:border-gold hover:bg-gold hover:text-midnight">
                          {q ? `${q} added` : "+"}
                        </button>
                      ) : (
                        <span className="text-right text-[10px] uppercase tracking-[0.2em] text-taupe">Unavailable<br />today</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </main>

      {cart.count > 0 && (
        <Link href="/order" className="fixed inset-x-3 bottom-[84px] z-30 flex items-center justify-between gap-7 bg-ivory py-4 pl-[26px] pr-[18px] text-midnight shadow-[0_18px_40px_rgba(0,0,0,0.45)] md:inset-x-auto md:bottom-7 md:left-1/2 md:-translate-x-1/2">
          <span className="text-sm"><span className="font-medium">{cart.count} {cart.count === 1 ? "item" : "items"}</span> · {formatNaira(cart.total)}</span>
          <span className="bg-midnight px-[18px] py-3 text-[11px] uppercase tracking-[0.24em] text-ivory">View Order</span>
        </Link>
      )}

      {sel && (
        <div className="fixed inset-0 z-50">
          <button type="button" aria-label="Close" onClick={() => setSelId(null)} className="absolute inset-0 w-full bg-[rgba(8,8,8,0.7)]" />
          <div role="dialog" aria-modal="true" aria-label={sel.name}
            className="sheet-up absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto bg-[#17120f] md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[480px]">
            <div className="relative flex aspect-[4/3] items-center justify-center bg-[#211a15]">
              {sel.image_path
                ? <Photo src={sel.image_path} alt={sel.image_alt ?? sel.name} fill sizes="480px" className="object-cover" />
                : <PlateIcon size={120} />}
              <button type="button" onClick={() => setSelId(null)} aria-label="Close dish" autoFocus
                className="absolute right-4 top-4 h-11 w-11 border border-ivory/30 bg-midnight/60 text-lg">×</button>
            </div>
            <div className="px-8 pb-10 pt-[34px]">
              <div className="text-[10px] uppercase tracking-[0.3em] text-gold">{selCat?.name}</div>
              <h3 className="mt-3 font-display text-[42px] font-light leading-[1.05]">{sel.name}</h3>
              <p className="mt-3.5 text-ivory/80">{sel.description}</p>
              <div className="mt-6 flex justify-between border-y border-ivory/12 py-4 text-sm">
                <span className="text-taupe">{meta(sel, selCat?.slug ?? "")}</span>
                <span className="font-medium tabular-nums">{formatNaira(sel.price_kobo)}</span>
              </div>
              {sel.is_available ? (
                <button type="button" onClick={() => { addItem(sel); setSelId(null); }} className="btn-gold mt-[26px] min-h-14 w-full">
                  Add to Order · {formatNaira(sel.price_kobo)}
                </button>
              ) : (
                <p className="mt-[26px] border border-ivory/14 p-[18px] text-sm text-taupe">This dish is unavailable today. It returns as soon as the kitchen has it again.</p>
              )}
              <Link href="/reservations" className="lnk eyebrow mt-[22px] inline-block pb-1.5">Or reserve a table</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
