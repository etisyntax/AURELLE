"use client";

import { useMemo, useState, useTransition } from "react";
import { clsx } from "clsx";
import { formatNaira } from "@/lib/money";
import type { StaffDish } from "@/lib/data/staff";
import { setDishSoldOut } from "@/app/actions/staff";

export function DishSwitches({ categories, items, branch }: { categories: { id: string; name: string }[]; items: StaffDish[]; branch: string }) {
  const [query, setQuery] = useState("");
  const [onlyOut, setOnlyOut] = useState(false);
  const [local, setLocal] = useState<Record<string, boolean>>({});
  const isOut = (d: StaffDish) => local[d.id] ?? d.sold_out;
  const outCount = items.filter((i) => i.on_menu && isOut(i)).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => (!q || i.name.toLowerCase().includes(q)) && (!onlyOut || (i.on_menu && (local[i.id] ?? i.sold_out))));
  }, [items, query, onlyOut, local]);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-4">
        <label className="block min-w-[220px] flex-1">
          <span className="text-[10px] tracking-[0.3em] text-gold">FIND A DISH</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Jollof, suya, zobo…"
            className="mt-1.5 w-full border-b border-ivory/25 bg-transparent py-3 text-base placeholder:text-ivory/40 focus:border-gold focus:outline-none" />
        </label>
        <button type="button" onClick={() => setOnlyOut((v) => !v)} aria-pressed={onlyOut}
          className={clsx("press min-h-11 border px-4 text-xs", onlyOut ? "border-ivory bg-ivory text-midnight" : "border-ivory/15 text-ivory/75")}>
          Sold out ({outCount})
        </button>
      </div>

      {categories.map((c) => {
        const list = visible.filter((i) => i.category_id === c.id);
        if (!list.length) return null;
        return (
          <section key={c.id} className="mt-10">
            <h2 className="border-b border-ivory/10 pb-3 font-sans text-sm text-ivory/70">{c.name}</h2>
            <ul className="grid md:grid-cols-2 md:gap-x-10">
              {list.map((d) => (
                <DishRow key={d.id} d={d} out={isOut(d)} branch={branch} onSaved={(v) => setLocal((m) => ({ ...m, [d.id]: v }))} />
              ))}
            </ul>
          </section>
        );
      })}
      {!visible.length && <p className="py-16 text-center text-ivory/55">{onlyOut ? "Nothing is sold out." : "No dish by that name."}</p>}
    </div>
  );
}

function DishRow({ d, out, branch, onSaved }: { d: StaffDish; out: boolean; branch: string; onSaved: (soldOut: boolean) => void }) {
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const available = d.on_menu && !out;

  const flip = () => {
    if (busy || !d.on_menu) return;
    const next = !out;
    onSaved(next);                    // show it at once, undo if the save fails
    setMsg(null);
    start(async () => {
      const res = await setDishSoldOut(d.id, branch, next);
      if (!res.ok) { onSaved(!next); setMsg(res.error); }
    });
  };

  return (
    <li className="border-b border-ivory/[0.06] py-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className={clsx("truncate", available ? "text-ivory" : "text-ivory/45 line-through decoration-ivory/30")}>{d.name}</p>
          <p className="text-xs tabular-nums text-ivory/45">
            {formatNaira(d.price_kobo)}
            {!d.on_menu ? " · Off the menu (admin)" : out ? <span className="text-gold"> · Sold out today</span> : ""}
          </p>
        </div>
        <button type="button" role="switch" aria-checked={available} aria-label={`${d.name} available`} onClick={flip} disabled={busy || !d.on_menu}
          className={clsx("press relative h-8 w-14 shrink-0 border transition-colors duration-200 disabled:cursor-not-allowed",
            available ? "border-gold bg-gold" : "border-ivory/25 bg-transparent", !d.on_menu && "opacity-40")}>
          <span className={clsx("absolute left-1 top-1 h-[22px] w-[22px] transition-transform duration-200 [transition-timing-function:var(--ease-out-strong)]",
            available ? "translate-x-6 bg-midnight" : "translate-x-0 bg-ivory/60")} />
        </button>
      </div>
      {msg && <p role="alert" className="mt-2 text-sm text-gold">{msg}</p>}
    </li>
  );
}
