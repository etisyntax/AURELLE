"use client";

import { useMemo, useState, useTransition } from "react";
import { clsx } from "clsx";
import type { AdminDish } from "@/lib/data/admin";
import { updateDish } from "@/app/actions/admin";

export function MenuEditor({ categories, items }: { categories: { id: string; name: string }[]; items: AdminDish[] }) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
  }, [items, query]);

  return (
    <div>
      <label className="block max-w-md">
        <span className="text-[10px] tracking-[0.3em] text-gold">FIND A DISH</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Jollof, suya, zobo…"
          className="mt-1.5 w-full border-b border-ivory/25 bg-transparent py-3 text-base placeholder:text-ivory/40 focus:border-gold focus:outline-none" />
      </label>

      <div className="mt-8 hidden grid-cols-[1fr_150px_110px_110px_90px] gap-4 border-b border-ivory/10 pb-2 text-xs text-ivory/50 md:grid">
        <span>Dish</span><span>Price (₦)</span><span>Signature</span><span>On the menu</span><span />
      </div>

      {categories.map((c) => {
        const list = visible.filter((i) => i.category_id === c.id);
        if (!list.length) return null;
        return (
          <section key={c.id} className="mt-8">
            <h2 className="pb-2 font-sans text-sm text-gold">{c.name}</h2>
            <ul>{list.map((d) => <DishEditRow key={d.id} d={d} />)}</ul>
          </section>
        );
      })}
      {!visible.length && <p className="py-16 text-center text-ivory/55">No dish by that name.</p>}
    </div>
  );
}

function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onClick}
      className={clsx("press relative h-7 w-12 shrink-0 border transition-colors duration-200", on ? "border-gold bg-gold" : "border-ivory/25")}>
      <span className={clsx("absolute left-1 top-1 h-[18px] w-[18px] transition-transform duration-200 [transition-timing-function:var(--ease-out-strong)]",
        on ? "translate-x-5 bg-midnight" : "bg-ivory/60")} />
    </button>
  );
}

function DishEditRow({ d }: { d: AdminDish }) {
  const [busy, start] = useTransition();
  const [price, setPrice] = useState(String(d.price_kobo / 100));
  const [sig, setSig] = useState(d.is_signature);
  const [onMenu, setOnMenu] = useState(d.is_available);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const priceNaira = Number(price.replace(/[^\d]/g, ""));
  const changed = priceNaira !== d.price_kobo / 100 || sig !== d.is_signature || onMenu !== d.is_available;

  const save = () => {
    if (busy || !changed) return;
    setMsg(null);
    start(async () => {
      const res = await updateDish({ id: d.id, priceNaira, isSignature: sig, isAvailable: onMenu });
      setMsg(res.ok ? { ok: true, text: "Saved" } : { ok: false, text: res.error });
      if (res.ok) setTimeout(() => setMsg(null), 2000);
    });
  };

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 border-b border-ivory/[0.06] py-4 md:grid-cols-[1fr_150px_110px_110px_90px]">
      <div className="col-span-2 min-w-0 md:col-span-1">
        <p className={clsx("truncate", !onMenu && "text-ivory/45")}>{d.name}</p>
        <p className="truncate text-xs text-ivory/45">{d.description}</p>
      </div>
      <label className="flex items-center gap-2 md:block">
        <span className="text-xs text-ivory/50 md:sr-only">Price ₦</span>
        <input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()}
          aria-label={`Price for ${d.name} in naira`}
          className="w-28 border-b border-ivory/25 bg-transparent py-2 text-base tabular-nums focus:border-gold focus:outline-none md:w-full" />
      </label>
      <span className="flex items-center gap-2"><span className="text-xs text-ivory/50 md:hidden">Signature</span><Toggle on={sig} label={`${d.name} is a signature dish`} onClick={() => setSig((v) => !v)} /></span>
      <span className="flex items-center gap-2"><span className="text-xs text-ivory/50 md:hidden">On the menu</span><Toggle on={onMenu} label={`${d.name} on the menu`} onClick={() => setOnMenu((v) => !v)} /></span>
      <span className="flex items-center justify-end gap-2">
        {msg && <span role={msg.ok ? "status" : "alert"} className={clsx("text-xs", msg.ok ? "text-ivory/60" : "text-gold")}>{msg.text}</span>}
        {changed && <button type="button" onClick={save} disabled={busy} className="btn-gold min-h-10 px-4 disabled:opacity-60">Save</button>}
      </span>
    </li>
  );
}
