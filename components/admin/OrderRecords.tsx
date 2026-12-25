"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { clsx } from "clsx";
import { Bike, ShoppingBag, ChevronDown } from "lucide-react";
import { formatNaira } from "@/lib/money";
import type { OrderRecord } from "@/lib/data/admin";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Lagos wall-clock parts of a timestamp (WAT is UTC+1 all year).
const lagos = (iso: string) => new Date(new Date(iso).getTime() + 3600e3);
const dayKey = (iso: string) => lagos(iso).toISOString().slice(0, 10);
const monthKey = (iso: string) => lagos(iso).toISOString().slice(0, 7);
const time = (iso: string) => {
  const d = lagos(iso);
  const h = d.getUTCHours(), m = d.getUTCMinutes();
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

const STATUS: Record<OrderRecord["status"], { label: string; tone: string }> = {
  pending: { label: "New", tone: "text-gold" },
  confirmed: { label: "Accepted", tone: "text-gold" },
  preparing: { label: "Cooking", tone: "text-gold" },
  ready: { label: "Ready", tone: "text-gold" },
  delivered: { label: "Completed", tone: "text-ivory/70" },
  cancelled: { label: "Cancelled", tone: "text-ivory/40" },
};

export type GroupTotal = { revenue_kobo: number; orders: number };

export function RecordsFilters({ view, filter, sort }: { view: string; filter: string; sort: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(sp.toString());
    next.set(key, value);
    next.delete("show");                       // a new filter starts from the top again
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
  const sel = "select-chev min-h-10 appearance-none border border-ivory/15 bg-transparent px-3 text-sm text-ivory [&>option]:bg-midnight";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label="Group by" className="flex border border-ivory/15 text-xs">
        {[["day", "By day"], ["month", "By month"]].map(([v, label]) => (
          <button key={v} type="button" onClick={() => set("view", v)} aria-pressed={view === v}
            className={clsx("press min-h-10 px-3", view === v ? "bg-ivory text-midnight" : "text-ivory/65 hover:text-ivory")}>{label}</button>
        ))}
      </div>
      <select aria-label="Show" value={filter} onChange={(e) => set("status", e.target.value)} className={sel}>
        <option value="all">All orders</option>
        <option value="taken">Completed and paid</option>
        <option value="open">Still open</option>
        <option value="cancelled">Cancelled</option>
      </select>
      <select aria-label="Sort" value={sort} onChange={(e) => set("sort", e.target.value)} className={sel}>
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="biggest">Biggest first</option>
      </select>
    </div>
  );
}

export function RecordsList({
  records, view, totals, moreHref, shown, total,
}: {
  records: OrderRecord[]; view: "day" | "month";
  totals: Record<string, GroupTotal>; moreHref: string | null; shown: number; total: number;
}) {
  // Group in the order the records arrive, so the chosen sort carries through.
  const groups: { key: string; rows: OrderRecord[] }[] = [];
  for (const r of records) {
    const key = view === "day" ? dayKey(r.created_at) : monthKey(r.created_at);
    const g = groups.find((x) => x.key === key);
    if (g) g.rows.push(r); else groups.push({ key, rows: [r] });
  }

  const title = (key: string) => {
    if (view === "month") { const [y, m] = key.split("-").map(Number); return `${LONG_MONTHS[m - 1]} ${y}`; }
    const d = new Date(`${key}T12:00:00Z`);
    const today = lagos(new Date().toISOString()).toISOString().slice(0, 10);
    const yest = new Date(new Date(`${today}T12:00:00Z`).getTime() - 864e5).toISOString().slice(0, 10);
    const base = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
    return key === today ? `Today, ${base}` : key === yest ? `Yesterday, ${base}` : `${DAYS[d.getUTCDay()]} ${base}`;
  };

  if (!records.length) {
    return <p className="border border-dashed border-ivory/10 px-4 py-14 text-center text-sm text-ivory/45">No orders match these filters.</p>;
  }

  return (
    <div>
      {groups.map((g) => {
        const t = totals[g.key];
        return (
          <section key={g.key} aria-label={title(g.key)}>
            <div className="sticky top-16 z-10 -mx-5 flex items-baseline justify-between gap-4 border-b border-ivory/10 bg-midnight/95 px-5 py-3 backdrop-blur md:mx-0 md:px-0">
              <h3 className="font-sans text-sm text-ivory">{title(g.key)}</h3>
              {t && (
                <p className="text-xs tabular-nums text-ivory/60">
                  Taken <span className="text-ivory">{formatNaira(t.revenue_kobo)}</span> · {t.orders} {t.orders === 1 ? "order" : "orders"}
                </p>
              )}
            </div>
            <ul>{g.rows.map((r) => <RecordRow key={r.id} r={r} showDate={view === "month"} />)}</ul>
          </section>
        );
      })}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-ivory/50">
        <span>Showing {shown} of {total}</span>
        {moreHref && <a href={moreHref} className="btn-line min-h-10 px-5 text-ivory">Show more</a>}
      </div>
    </div>
  );
}

function RecordRow({ r, showDate }: { r: OrderRecord; showDate: boolean }) {
  const [open, setOpen] = useState(false);
  const s = STATUS[r.status];
  const d = lagos(r.created_at);
  const when = showDate ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${time(r.created_at)}` : time(r.created_at);
  const Icon = r.fulfilment === "delivery" ? Bike : ShoppingBag;

  return (
    <li className="border-b border-ivory/[0.06]">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex w-full items-center gap-4 py-4 text-left">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ivory/15 text-ivory/70" aria-hidden>
          <Icon size={16} strokeWidth={1.5} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] text-ivory">{r.customer_name}</span>
          <span className="block truncate text-xs text-ivory/50">
            {when} · {r.fulfilment === "pickup" ? "Pickup" : `Delivery${r.zone ? `, ${r.zone.name}` : ""}`}{r.branch ? ` · ${r.branch.city}` : ""}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className={clsx("block text-[15px] tabular-nums", r.status === "cancelled" ? "text-ivory/40 line-through" : "text-ivory")}>{formatNaira(r.total_kobo)}</span>
          <span className={clsx("block text-xs", s.tone)}>{s.label}</span>
        </span>
        <ChevronDown size={16} className={clsx("hidden shrink-0 text-ivory/40 transition-transform duration-200 sm:block", open && "rotate-180")} aria-hidden />
      </button>

      {open && (
        <div className="mb-4 ml-14 border-l border-gold/40 pl-4 text-sm">
          <ul className="space-y-1">
            {r.items.map((it, i) => (
              <li key={i} className="flex justify-between gap-4">
                <span><span className="tabular-nums text-gold">{it.qty}×</span> {it.name_snapshot}</span>
                <span className="tabular-nums text-ivory/70">{formatNaira(it.line_total_kobo)}</span>
              </li>
            ))}
            {r.delivery_fee_kobo > 0 && (
              <li className="flex justify-between gap-4 text-ivory/60"><span>Delivery</span><span className="tabular-nums">{formatNaira(r.delivery_fee_kobo)}</span></li>
            )}
          </ul>
          <p className="mt-3 text-xs text-ivory/50">
            {r.order_no} · {r.payment_status === "paid" ? "Paid online" : r.fulfilment === "pickup" ? "Pay at pickup" : "Pay on delivery"} ·{" "}
            <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="lnk">{r.phone}</a>
            {r.cancel_reason ? ` · Cancelled: ${r.cancel_reason}` : ""}
          </p>
        </div>
      )}
    </li>
  );
}
