"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { formatNaira } from "@/lib/money";
import type { StaffDish } from "@/lib/data/staff";
import { setDishAvailable } from "@/app/actions/staff";

export function DishSwitches({ categories, items }: { categories: { id: string; name: string }[]; items: StaffDish[] }) {
  const [query, setQuery] = useState("");
  const [onlyOff, setOnlyOff] = useState(false);
  const [local, setLocal] = useState<Record<string, boolean>>({});
  const off = items.filter((i) => !(local[i.id] ?? i.is_available)).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => (!q || i.name.toLowerCase().includes(q)) && (!onlyOff || !(local[i.id] ?? i.is_available)));
  }, [items, query, onlyOff, local]);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-4">
        <label className="block min-w-[220px] flex-1">
          <span className="text-[10px] tracking-[0.3em] text-gold">FIND A DISH</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Jollof, suya, zobo…"
            className="mt-1.5 w-full border-b border-ivory/25 bg-transparent py-3 text-base placeholder:text-ivory/40 focus:border-gold focus:outline-none" />
        </label>
        <button type="button" onClick={() => setOnlyOff((v) => !v)} aria-pressed={onlyOff}
          className={clsx("press min-h-11 border px-4 text-xs", onlyOff ? "border-ivory bg-ivory text-midnight" : "border-ivory/15 text-ivory/75")}>
          Off today ({off})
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
                <DishRow key={d.id} d={d} on={local[d.id] ?? d.is_available} onSaved={(v) => setLocal((m) => ({ ...m, [d.id]: v }))} />
              ))}
            </ul>
          </section>
        );
      })}
      {!visible.length && <p className="py-16 text-center text-ivory/55">{onlyOff ? "Every dish is on." : "No dish by that name."}</p>}
    </div>
  );
}

function DishRow({ d, on, onSaved }: { d: StaffDish; on: boolean; onSaved: (v: boolean) => void }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  const flip = () => {
    if (busy) return;
    const next = !on;
    onSaved(next);                    // show it at once, undo if the save fails
    setMsg(null);
    start(async () => {
      const res = await setDishAvailable(d.id, next);
      if (!res.ok) { onSaved(!next); setMsg(res.error); }
      router.refresh();
    });
  };

  return (
    <li className="border-b border-ivory/[0.06] py-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className={clsx("truncate", on ? "text-ivory" : "text-ivory/45 line-through decoration-ivory/30")}>{d.name}</p>
          <p className="text-xs tabular-nums text-ivory/45">{formatNaira(d.price_kobo)}{on ? "" : " · Off today"}</p>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-label={`${d.name} available`} onClick={flip} disabled={busy}
          className={clsx("press relative h-8 w-14 shrink-0 border transition-colors duration-200",
            on ? "border-gold bg-gold" : "border-ivory/25 bg-transparent")}>
          <span className={clsx("absolute top-1 h-[22px] w-[22px] transition-transform duration-200 [transition-timing-function:var(--ease-out-strong)]",
            on ? "left-1 translate-x-6 bg-midnight" : "left-1 translate-x-0 bg-ivory/60")} />
        </button>
      </div>
      {msg && <p role="alert" className="mt-2 text-sm text-gold">{msg}</p>}
    </li>
  );
}
