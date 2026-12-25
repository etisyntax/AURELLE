"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { Bike, ShoppingBag, ChevronDown, Phone, MapPin, CalendarPlus } from "lucide-react";
import { formatNaira } from "@/lib/money";
import { formatSlot } from "@/lib/time";
import { useCart } from "@/components/cart/CartProvider";
import type { MyBooking, MyOrder } from "@/lib/data/account";
import { cancelMyBooking, cancelMyOrder, updateMyDetails, type AccountResult } from "@/app/actions/account";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const tag = "text-[10px] tracking-[0.3em] text-gold";

type Tab = "bookings" | "orders" | "details";

export function AccountTabs({ bookings, orders, me, today, nowMin }: {
  bookings: MyBooking[]; orders: MyOrder[]; me: { name: string; email: string; phone: string };
  today: string; nowMin: number;
}) {
  const activeOrders = orders.filter((o) => !["delivered", "cancelled"].includes(o.status));
  const [tab, setTab] = useState<Tab>(activeOrders.length ? "orders" : "bookings");

  const isUpcoming = (b: MyBooking) => {
    if (b.status !== "pending" && b.status !== "confirmed") return false;
    if (b.reservation_date > today) return true;
    if (b.reservation_date < today) return false;
    const [h, m] = b.slot_time.split(":").map(Number);
    return h * 60 + m >= nowMin - 120;   // still shown until 2 hours after the table time
  };
  const upcoming = bookings.filter(isUpcoming).reverse();   // soonest first
  const past = bookings.filter((b) => !isUpcoming(b));

  return (
    <div>
      <div role="tablist" aria-label="Your account" className="flex border-b border-ivory/10">
        {([["bookings", "Bookings", upcoming.length], ["orders", "Orders", activeOrders.length], ["details", "Details", 0]] as const).map(([id, label, n]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={clsx("press relative px-4 py-4 text-sm md:px-6", tab === id ? "text-ivory" : "text-ivory/55 hover:text-ivory")}>
            {label}{n > 0 && <span className="ml-2 inline-flex min-w-5 justify-center bg-gold px-1 text-[11px] tabular-nums text-midnight">{n}</span>}
            {tab === id && <span className="absolute inset-x-4 -bottom-px h-px bg-gold md:inset-x-6" />}
          </button>
        ))}
      </div>

      {tab === "bookings" && (
        <div role="tabpanel" className="pt-10">
          <h2 className="font-sans text-sm text-ivory/70">Upcoming</h2>
          {upcoming.length === 0 ? (
            <div className="mt-4 border border-dashed border-ivory/15 px-6 py-12 text-center">
              <p className="text-ivory/70">No tables booked yet.</p>
              <Link href="/reservations" className="btn-gold mt-6 inline-flex">Book a table</Link>
            </div>
          ) : (
            <ul className="mt-4 grid gap-4 md:grid-cols-2">{upcoming.map((b) => <UpcomingBooking key={b.id} b={b} />)}</ul>
          )}

          {past.length > 0 && (
            <>
              <h2 className="mt-14 font-sans text-sm text-ivory/70">Past and cancelled</h2>
              <ul className="mt-2">
                {past.map((b) => {
                  const d = new Date(`${b.reservation_date}T12:00:00Z`);
                  return (
                    <li key={b.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ivory/[0.06] py-4 text-sm">
                      <span>{d.getUTCDate()} {MONTHS[d.getUTCMonth()]} {d.getUTCFullYear()} · {formatSlot(b.slot_time)} · {b.branch?.city} · {b.guests} {b.guests === 1 ? "guest" : "guests"}</span>
                      <span className={b.status === "cancelled" ? "text-ivory/40" : "text-ivory/60"}>{b.status === "cancelled" ? "Cancelled" : b.status === "completed" ? "Dined" : "Past"}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}

      {tab === "orders" && (
        <div role="tabpanel" className="pt-10">
          {activeOrders.length > 0 && (
            <>
              <h2 className="font-sans text-sm text-ivory/70">On its way</h2>
              <ul className="mt-4 grid gap-4">{activeOrders.map((o) => <ActiveOrder key={o.id} o={o} />)}</ul>
            </>
          )}
          <h2 className={clsx("font-sans text-sm text-ivory/70", activeOrders.length > 0 && "mt-14")}>All orders</h2>
          {orders.length === 0 ? (
            <div className="mt-4 border border-dashed border-ivory/15 px-6 py-12 text-center">
              <p className="text-ivory/70">No orders yet.</p>
              <Link href="/order" className="btn-gold mt-6 inline-flex">Order online</Link>
            </div>
          ) : (
            <ul className="mt-2">{orders.map((o) => <OrderRow key={o.id} o={o} />)}</ul>
          )}
        </div>
      )}

      {tab === "details" && <Details me={me} />}
    </div>
  );
}

function useAction() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const run = (fn: () => Promise<AccountResult>, after?: () => void) => {
    if (busy) return;
    setMsg(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) setMsg(res.error); else after?.();
      router.refresh();
    });
  };
  return { busy, msg, run };
}

// A calendar file for the booking, built in the browser.
function icsHref(b: MyBooking) {
  const [h, m] = b.slot_time.split(":").map(Number);
  const start = new Date(Date.UTC(+b.reservation_date.slice(0, 4), +b.reservation_date.slice(5, 7) - 1, +b.reservation_date.slice(8, 10), h - 1, m));
  const end = new Date(start.getTime() + 2 * 3600e3);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const where = b.branch ? `${b.branch.street}, ${b.branch.area}, ${b.branch.city}` : "AURÉLLE";
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AURELLE//Booking//EN", "BEGIN:VEVENT", `UID:${b.ref_no}@aurelle`,
    `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`, `SUMMARY:Dinner at AURÉLLE ${b.branch?.city ?? ""}`.trim(),
    `LOCATION:${where}`, `DESCRIPTION:Booking ${b.ref_no}, ${b.guests} guests`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}

function UpcomingBooking({ b }: { b: MyBooking }) {
  const { busy, msg, run } = useAction();
  const [confirming, setConfirming] = useState(false);
  const d = new Date(`${b.reservation_date}T12:00:00Z`);
  const owed = b.deposit_required && b.deposit_payment_status !== "paid";

  return (
    <li className="border border-ivory/15 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={tag}>{b.branch?.city.toUpperCase()}</p>
          <p className="mt-3 font-display text-[34px] leading-none">{DAYS[d.getUTCDay()]} {d.getUTCDate()} {MONTHS[d.getUTCMonth()]}</p>
          <p className="mt-2 text-ivory/80">{formatSlot(b.slot_time)} · {b.guests} {b.guests === 1 ? "guest" : "guests"}{b.experience ? ` · ${b.experience.title}` : ""}</p>
        </div>
        <span className={clsx("shrink-0 text-xs", b.status === "pending" ? "text-gold" : "text-ivory/70")}>{b.status === "pending" ? "Waiting for confirmation" : "Confirmed"}</span>
      </div>
      {b.branch && <p className="mt-4 text-sm text-ivory/55">{b.branch.street}, {b.branch.area}</p>}
      {owed && <p className="mt-2 text-sm text-gold">Deposit of {formatNaira(b.deposit_amount_kobo)} still to pay. The restaurant will contact you.</p>}
      <p className="mt-1 text-xs text-ivory/40">{b.ref_no}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        <a href={icsHref(b)} download={`aurelle-${b.ref_no}.ics`} className="press inline-flex min-h-10 items-center gap-2 border border-ivory/15 px-3 text-xs text-ivory/80 hover:border-gold hover:text-gold">
          <CalendarPlus size={14} aria-hidden /> Add to calendar
        </a>
        {b.branch?.maps_url && (
          <a href={b.branch.maps_url} target="_blank" rel="noopener noreferrer" className="press inline-flex min-h-10 items-center gap-2 border border-ivory/15 px-3 text-xs text-ivory/80 hover:border-gold hover:text-gold">
            <MapPin size={14} aria-hidden /> Directions
          </a>
        )}
        {b.branch && (
          <a href={`tel:${b.branch.phone.replace(/\s/g, "")}`} className="press inline-flex min-h-10 items-center gap-2 border border-ivory/15 px-3 text-xs text-ivory/80 hover:border-gold hover:text-gold">
            <Phone size={14} aria-hidden /> Call
          </a>
        )}
        {!confirming ? (
          <button type="button" onClick={() => setConfirming(true)} className="press min-h-10 px-2 text-xs text-ivory/50 hover:text-ivory">Cancel booking</button>
        ) : (
          <span className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-ivory/70">Cancel this table?</span>
            <button type="button" disabled={busy} onClick={() => run(() => cancelMyBooking(b.id), () => setConfirming(false))} className="btn-line min-h-10 px-3 text-gold disabled:opacity-60">Yes, cancel</button>
            <button type="button" onClick={() => setConfirming(false)} className="press min-h-10 px-2 text-ivory/60">Keep it</button>
          </span>
        )}
      </div>
      {msg && <p role="alert" className="mt-3 text-sm text-gold">{msg}</p>}
    </li>
  );
}

const STEPS = ["Received", "Accepted", "Cooking", "Ready", "Done"] as const;
const stepIndex = (s: MyOrder["status"]) => ({ pending: 0, confirmed: 1, preparing: 2, ready: 3, delivered: 4, cancelled: -1 }[s]);

function ActiveOrder({ o }: { o: MyOrder }) {
  const { busy, msg, run } = useAction();
  const [confirming, setConfirming] = useState(false);
  const at = stepIndex(o.status);
  const labels = o.fulfilment === "pickup" ? STEPS.map((s) => (s === "Ready" ? "Ready to collect" : s === "Done" ? "Collected" : s))
    : STEPS.map((s) => (s === "Ready" ? "On its way" : s === "Done" ? "Delivered" : s));

  return (
    <li className="border border-ivory/15 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="text-ivory">{o.order_no} · {o.fulfilment === "pickup" ? `Pickup at ${o.branch?.city}` : `Delivery to ${o.zone?.name ?? o.address_line}`}</p>
        <p className="tabular-nums">{formatNaira(o.total_kobo)}</p>
      </div>
      <ol className="mt-5 grid grid-cols-5 gap-1" aria-label="Order progress">
        {labels.map((l, i) => (
          <li key={l} className="text-[11px]" aria-current={i === at ? "step" : undefined}>
            <span className={clsx("block h-[3px]", i <= at ? "bg-gold" : "bg-ivory/15")} />
            <span className={clsx("mt-2 block", i === at ? "text-ivory" : i < at ? "text-ivory/60" : "text-ivory/35")}>{l}</span>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {o.branch && (
          <a href={`tel:${o.branch.phone.replace(/\s/g, "")}`} className="press inline-flex min-h-10 items-center gap-2 border border-ivory/15 px-3 text-xs text-ivory/80 hover:border-gold hover:text-gold">
            <Phone size={14} aria-hidden /> Call {o.branch.city}
          </a>
        )}
        {o.status === "pending" && (!confirming ? (
          <button type="button" onClick={() => setConfirming(true)} className="press min-h-10 px-2 text-xs text-ivory/50 hover:text-ivory">Cancel order</button>
        ) : (
          <span className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-ivory/70">Cancel this order?</span>
            <button type="button" disabled={busy} onClick={() => run(() => cancelMyOrder(o.id), () => setConfirming(false))} className="btn-line min-h-10 px-3 text-gold disabled:opacity-60">Yes, cancel</button>
            <button type="button" onClick={() => setConfirming(false)} className="press min-h-10 px-2 text-ivory/60">Keep it</button>
          </span>
        ))}
      </div>
      {msg && <p role="alert" className="mt-3 text-sm text-gold">{msg}</p>}
    </li>
  );
}

const ORDER_STATUS: Record<MyOrder["status"], string> = {
  pending: "Received", confirmed: "Accepted", preparing: "Cooking", ready: "Ready", delivered: "Completed", cancelled: "Cancelled",
};

function OrderRow({ o }: { o: MyOrder }) {
  const router = useRouter();
  const cart = useCart();
  const [open, setOpen] = useState(false);
  const d = new Date(new Date(o.created_at).getTime() + 3600e3);
  const Icon = o.fulfilment === "delivery" ? Bike : ShoppingBag;
  const again = o.items.filter((i) => i.menu_item_id);

  // Puts the same dishes back in the basket. The order page then checks today's
  // prices and anything sold out before checkout.
  const orderAgain = () => {
    for (const it of again) for (let n = 0; n < it.qty; n++) cart.add({ id: it.menu_item_id!, name: it.name_snapshot, price_kobo: it.unit_price_kobo });
    router.push(o.branch ? `/order?branch=${o.branch.slug}` : "/order");
  };

  return (
    <li className="border-b border-ivory/[0.06]">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-4 py-4 text-left">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ivory/15 text-ivory/70" aria-hidden><Icon size={16} strokeWidth={1.5} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px]">{o.items.map((i) => i.name_snapshot).slice(0, 2).join(", ")}{o.items.length > 2 ? ` +${o.items.length - 2}` : ""}</span>
          <span className="block truncate text-xs text-ivory/50">{d.getUTCDate()} {MONTHS[d.getUTCMonth()]}, {d.toISOString().slice(11, 16)} · {o.fulfilment === "pickup" ? "Pickup" : "Delivery"} · {o.branch?.city}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className={clsx("block text-[15px] tabular-nums", o.status === "cancelled" && "text-ivory/40 line-through")}>{formatNaira(o.total_kobo)}</span>
          <span className={clsx("block text-xs", o.status === "cancelled" ? "text-ivory/40" : o.status === "delivered" ? "text-ivory/60" : "text-gold")}>{ORDER_STATUS[o.status]}</span>
        </span>
        <ChevronDown size={16} className={clsx("hidden shrink-0 text-ivory/40 transition-transform duration-200 sm:block", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="mb-4 ml-14 border-l border-gold/40 pl-4 text-sm">
          <ul className="space-y-1">
            {o.items.map((it, i) => (
              <li key={i} className="flex justify-between gap-4"><span><span className="text-gold">{it.qty}×</span> {it.name_snapshot}</span><span className="tabular-nums text-ivory/70">{formatNaira(it.line_total_kobo)}</span></li>
            ))}
            {o.delivery_fee_kobo > 0 && <li className="flex justify-between gap-4 text-ivory/60"><span>Delivery</span><span className="tabular-nums">{formatNaira(o.delivery_fee_kobo)}</span></li>}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {again.length > 0 && <button type="button" onClick={orderAgain} className="btn-gold min-h-10 px-5">Order again</button>}
            <span className="text-xs text-ivory/45">{o.order_no}</span>
          </div>
        </div>
      )}
    </li>
  );
}

function Details({ me }: { me: { name: string; email: string; phone: string } }) {
  const { busy, msg, run } = useAction();
  const [name, setName] = useState(me.name);
  const [phone, setPhone] = useState(me.phone);
  const [saved, setSaved] = useState(false);
  const field = "mt-1.5 w-full border-b border-ivory/25 bg-transparent py-3 text-base focus:border-gold focus:outline-none";

  return (
    <div role="tabpanel" className="max-w-md pt-10">
      <form onSubmit={(e) => { e.preventDefault(); setSaved(false); run(() => updateMyDetails({ name, phone }), () => setSaved(true)); }} className="grid gap-7" noValidate>
        <label className="block"><span className={tag}>FULL NAME</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={field} /></label>
        <label className="block"><span className={tag}>PHONE</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" className={field} placeholder="0803 000 0000" /></label>
        <div><span className={tag}>EMAIL</span><p className="mt-3 text-ivory/70">{me.email}</p></div>
        <p className="text-xs text-ivory/45">We fill these in for you when you book a table or order.</p>
        {msg && <p role="alert" className="text-sm text-gold">{msg}</p>}
        {saved && !msg && <p role="status" className="text-sm text-ivory/70">Saved.</p>}
        <button type="submit" disabled={busy || (name === me.name && phone === me.phone)} className="btn-gold w-full disabled:opacity-50">Save details</button>
      </form>
    </div>
  );
}
