"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { Branch } from "@/lib/data/public";

// Quick table search in the hero. It only collects the choices and opens the
// reservations page, where real availability for that branch is checked.
function todayInLagos() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

const TIMES = Array.from({ length: 20 }, (_, i) => {
  const mins = 12 * 60 + i * 30; // 12:00 to 21:30 in 30-minute steps
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${mins % 60 === 0 ? "00" : "30"}`;
});

const field = "flex flex-col gap-1 px-[22px] py-3.5";
const tag = "text-[10px] tracking-[0.3em] text-gold";
const control = "min-h-7 bg-transparent text-[15px] text-ivory focus:outline-none [color-scheme:dark]";

export function BookingBar({ branches }: { branches: Branch[] }) {
  const router = useRouter();
  const min = useMemo(todayInLagos, []);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    const q = new URLSearchParams(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>);
    router.push(`/reservations?${q.toString()}`);
  }

  return (
    <form onSubmit={submit} aria-label="Find a table" className="wrap relative pb-14">
      <div className="grid grid-cols-2 border-y border-ivory/20 bg-midnight/60 md:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <label className={`${field} border-r border-ivory/15`}>
          <span className={tag}>LOCATION</span>
          <select name="branch" className={control} defaultValue={branches[0]?.slug}>
            {branches.map((b) => <option key={b.slug} value={b.slug} className="text-midnight">{b.city}</option>)}
          </select>
        </label>
        <label className={`${field} md:border-r md:border-ivory/15`}>
          <span className={tag}>DATE</span>
          <input name="date" type="date" min={min} defaultValue={min} required className={`${control} min-w-0`} />
        </label>
        <label className={`${field} border-r border-t border-ivory/15 md:border-t-0`}>
          <span className={tag}>GUESTS</span>
          <select name="guests" className={control} defaultValue="2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n} className="text-midnight">{n} {n === 1 ? "guest" : "guests"}</option>
            ))}
          </select>
        </label>
        <label className={`${field} border-t border-ivory/15 md:border-t-0`}>
          <span className={tag}>TIME</span>
          <select name="time" className={control} defaultValue="19:00">
            {TIMES.map((t) => <option key={t} value={t} className="text-midnight">{t}</option>)}
          </select>
        </label>
        <button
          type="submit" disabled={busy}
          className="col-span-2 min-h-14 bg-ivory px-10 text-[11px] uppercase tracking-[0.26em] text-midnight transition-colors hover:bg-gold disabled:opacity-70 md:col-span-1 md:min-h-[72px]"
        >
          {busy ? "Finding" : "Find a Table"}
        </button>
      </div>
    </form>
  );
}
