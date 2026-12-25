"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { bookingDays, defaultSlot, type HoursRow } from "@/lib/hours";
import type { Branch } from "@/lib/data/public";

// Quick table search. On a laptop it is a bar of four fields; on a phone it
// collapses to one row that opens a bottom sheet. It only collects choices and
// opens the reservations page, where real availability for that branch is checked.

const GUESTS = Array.from({ length: 12 }, (_, i) => i + 1);
const guestLabel = (n: number) => `${n} ${n === 1 ? "guest" : "guests"}${n >= 8 ? ", deposit" : ""}`;

const tag = "text-[10px] tracking-[0.3em] text-gold";
const control = "min-h-7 w-full bg-transparent text-[15px] text-ivory focus:outline-none focus-visible:ring-1 focus-visible:ring-gold [color-scheme:dark]";

export function BookingBar({ branches, hours }: { branches: Branch[]; hours: HoursRow[] }) {
  const router = useRouter();
  // Days and times depend on the visitor's clock, so they are filled in after load.
  const [days, setDays] = useState<ReturnType<typeof bookingDays>>([]);
  const [branch, setBranch] = useState(branches[0]?.slug ?? "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState(2);
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const d = bookingDays(hours);
    setDays(d);
    if (d[0]) { setDate(d[0].value); setTime(defaultSlot(d[0].slots)); }
  }, [hours]);

  const slots = useMemo(() => days.find((d) => d.value === date)?.slots ?? [], [days, date]);
  const dayShort = days.find((d) => d.value === date)?.short ?? "Today";
  const city = branches.find((b) => b.slug === branch)?.city ?? "";

  function pickDate(v: string) {
    setDate(v);
    const next = days.find((d) => d.value === v)?.slots ?? [];
    if (!next.includes(time)) setTime(defaultSlot(next));
  }

  // One submit only, however many taps.
  function go() {
    if (lock.current || !date || !time) return;
    lock.current = true;
    setBusy(true);
    router.push(`/reservations?${new URLSearchParams({ branch, date, time, guests: String(guests) })}`);
  }

  // Sheet: lock page scroll, close on Escape, move focus into it.
  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sheetRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [sheet]);

  const ready = days.length > 0;

  return (
    <div className="wrap relative pb-14">
      {/* Laptop */}
      <form
        aria-label="Find a table" onSubmit={(e) => { e.preventDefault(); go(); }}
        className="hidden grid-cols-[repeat(4,minmax(0,1fr))_auto] border-y border-ivory/20 bg-midnight/60 md:grid"
      >
        <label className="flex flex-col gap-0.5 border-r border-ivory/15 px-[22px] py-3.5">
          <span className={tag}>LOCATION</span>
          <select className={control} value={branch} onChange={(e) => setBranch(e.target.value)}>
            {branches.map((b) => <option key={b.slug} value={b.slug} className="bg-midnight">{b.city}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-0.5 border-r border-ivory/15 px-[22px] py-3.5">
          <span className={tag}>DATE</span>
          <select className={control} value={date} onChange={(e) => pickDate(e.target.value)} disabled={!ready}>
            {!ready && <option>Today</option>}
            {days.map((d) => <option key={d.value} value={d.value} className="bg-midnight">{d.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-0.5 border-r border-ivory/15 px-[22px] py-3.5">
          <span className={tag}>GUESTS</span>
          <select className={control} value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
            {GUESTS.map((n) => <option key={n} value={n} className="bg-midnight">{guestLabel(n)}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-0.5 px-[22px] py-3.5">
          <span className={tag}>TIME</span>
          <select className={control} value={time} onChange={(e) => setTime(e.target.value)} disabled={!ready}>
            {!ready && <option>19:00</option>}
            {slots.map((t) => <option key={t} value={t} className="bg-midnight">{t}</option>)}
          </select>
        </label>
        <button type="submit" disabled={busy || !ready} className="btn-gold min-h-[72px] border-ivory bg-ivory px-10 disabled:opacity-70">
          {busy ? "Finding…" : "Find a Table"}
        </button>
      </form>

      {/* Phone */}
      <button
        type="button" onClick={() => setSheet(true)} disabled={!ready}
        className="press flex min-h-[60px] w-full items-stretch justify-between gap-3 border border-ivory/25 bg-midnight/70 text-left md:hidden"
      >
        <span className="flex flex-col justify-center py-2 pl-[18px] text-sm">
          <span className={tag}>FIND A TABLE</span>
          <span className="tabular-nums">{city} · {dayShort} · {guests} {guests === 1 ? "guest" : "guests"} · {time || "19:00"}</span>
        </span>
        <span className="flex items-center bg-ivory px-5 text-[11px] uppercase tracking-[0.24em] text-midnight">Search</span>
      </button>

      {sheet && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="Close" onClick={() => setSheet(false)} className="absolute inset-0 w-full bg-[rgba(8,8,8,0.7)]" />
          <div
            ref={sheetRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Find a table"
            className="sheet-in absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto overscroll-contain border-t border-ivory/12 bg-[#17120f] px-5 pt-3 focus:outline-none"
            style={{ paddingBottom: "max(28px, env(safe-area-inset-bottom))" }}
          >
            <div aria-hidden className="mx-auto mb-[18px] h-1 w-10 rounded-full bg-ivory/25" />
            <div className="flex items-center justify-between">
              <p className="font-display text-[30px] leading-tight">Find a table</p>
              <button type="button" onClick={() => setSheet(false)} aria-label="Close" className="h-11 w-11 text-xl text-taupe">×</button>
            </div>
            <div className="mt-3 grid grid-cols-2 border-t border-ivory/14">
              <label className="col-span-2 flex flex-col gap-0.5 border-b border-ivory/14 py-3.5">
                <span className={tag}>LOCATION</span>
                <select className={`${control} text-base`} value={branch} onChange={(e) => setBranch(e.target.value)}>
                  {branches.map((b) => <option key={b.slug} value={b.slug} className="bg-midnight">{b.city}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-0.5 border-b border-ivory/14 py-3.5 pr-4">
                <span className={tag}>DATE</span>
                <select className={`${control} text-base`} value={date} onChange={(e) => pickDate(e.target.value)}>
                  {days.map((d) => <option key={d.value} value={d.value} className="bg-midnight">{d.label}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-0.5 border-b border-l border-ivory/14 py-3.5 pl-4">
                <span className={tag}>GUESTS</span>
                <select className={`${control} text-base`} value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                  {GUESTS.map((n) => <option key={n} value={n} className="bg-midnight">{guestLabel(n)}</option>)}
                </select>
              </label>
            </div>
            <p className={`${tag} mb-2.5 mt-[18px]`}>TIME</p>
            <div role="radiogroup" aria-label="Time" className="flex flex-wrap gap-2">
              {slots.map((t) => (
                <button
                  key={t} type="button" role="radio" aria-checked={t === time} onClick={() => setTime(t)}
                  className={clsx("press min-h-11 border px-4 text-sm tabular-nums",
                    t === time ? "border-ivory bg-ivory text-midnight" : "border-ivory/30 text-ivory")}
                >
                  {t}
                </button>
              ))}
            </div>
            {guests >= 8 && <p className="mt-4 text-[13px] text-taupe">Tables of 8 or more pay a refundable deposit when booking.</p>}
            <button type="button" onClick={go} disabled={busy || !time} className="btn-gold mt-[22px] min-h-14 w-full disabled:opacity-70">
              {busy ? "Finding…" : `Find a table at ${time}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
