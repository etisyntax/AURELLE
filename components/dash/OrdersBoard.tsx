"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { clsx } from "clsx";
import { Bell, BellOff, Phone, ChevronDown } from "lucide-react";
import { formatNaira } from "@/lib/money";
import type { StaffOrder } from "@/lib/data/staff";
import { advanceOrder, cancelOrder, type StaffResult } from "@/app/actions/staff";

type Col = "new" | "kitchen" | "ready";
const COLS: { id: Col; title: string; statuses: StaffOrder["status"][] }[] = [
  { id: "new", title: "New", statuses: ["pending"] },
  { id: "kitchen", title: "In the kitchen", statuses: ["confirmed", "preparing"] },
  { id: "ready", title: "Ready", statuses: ["ready"] },
];

// Minutes before a ticket is flagged as waiting too long, per stage.
const LATE_AFTER: Partial<Record<StaffOrder["status"], number>> = { pending: 5, confirmed: 10, preparing: 30, ready: 20 };

function nextLabel(o: StaffOrder) {
  switch (o.status) {
    case "pending": return "Accept";
    case "confirmed": return "Start cooking";
    case "preparing": return o.fulfilment === "pickup" ? "Ready for pickup" : "Send out";
    case "ready": return o.fulfilment === "pickup" ? "Collected" : "Delivered";
    default: return null;
  }
}

function stageLabel(o: StaffOrder) {
  if (o.status === "confirmed") return "Accepted";
  if (o.status === "preparing") return "Cooking";
  if (o.status === "ready") return o.fulfilment === "pickup" ? "Waiting for guest" : "Out for delivery";
  if (o.status === "delivered") return o.fulfilment === "pickup" ? "Collected" : "Delivered";
  if (o.status === "cancelled") return "Cancelled";
  return "New";
}

function useMinutesSince() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return (iso: string) => (now === null ? null : Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000)));
}

function chime() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.18].forEach((delay, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = i === 0 ? 880 : 1320;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.4);
    });
    setTimeout(() => void ctx.close(), 1000);
  } catch { /* sound is a nice-to-have */ }
}

const SOUND_KEY = "aurelle.staff.sound.v1";

const NEXT_STATUS: Partial<Record<StaffOrder["status"], StaffOrder["status"]>> = {
  pending: "confirmed", confirmed: "preparing", preparing: "ready", ready: "delivered",
};

type Ctl = {
  move: (id: string, status: StaffOrder["status"]) => void;
  saving: Set<string>;
  setSaving: (id: string, on: boolean) => void;
  notify: (msg: string | null) => void;
};

export function OrdersBoard({ orders: fromServer, showBranch }: { orders: StaffOrder[]; showBranch: boolean }) {
  // Tickets move the instant they're tapped; the server confirms in the background
  // and the board snaps back with a message if it didn't save.
  const [orders, move] = useOptimistic(fromServer, (cur: StaffOrder[], m: { id: string; status: StaffOrder["status"] }) =>
    cur.map((o) => (o.id === m.id ? { ...o, status: m.status, updated_at: new Date().toISOString() } : o)));
  const [saving, setSavingSet] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const ctl: Ctl = {
    move: (id, status) => move({ id, status }),
    saving,
    setSaving: (id, on) => setSavingSet((cur) => { const n = new Set(cur); if (on) n.add(id); else n.delete(id); return n; }),
    notify: setNotice,
  };
  const minutes = useMinutesSince();
  const [tab, setTab] = useState<Col>("new");
  const [sound, setSound] = useState(false);
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    try { setSound(localStorage.getItem(SOUND_KEY) === "on"); } catch { /* private mode */ }
  }, []);

  // A chime when a new order lands, never for the ones already on screen at load.
  useEffect(() => {
    const ids = new Set(orders.filter((o) => o.status === "pending").map((o) => o.id));
    if (seen.current && sound && [...ids].some((id) => !seen.current!.has(id))) chime();
    seen.current = ids;
  }, [orders, sound]);

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    if (next) chime();
    try { localStorage.setItem(SOUND_KEY, next ? "on" : "off"); } catch { /* private mode */ }
  };

  const open = orders.filter((o) => !["delivered", "cancelled"].includes(o.status));
  const finished = orders.filter((o) => ["delivered", "cancelled"].includes(o.status)).reverse();
  const byCol = (c: (typeof COLS)[number]) => open.filter((o) => c.statuses.includes(o.status));

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <div role="tablist" aria-label="Stage" className="flex border border-ivory/15 text-xs md:hidden">
          {COLS.map((c) => (
            <button key={c.id} role="tab" aria-selected={tab === c.id} onClick={() => setTab(c.id)}
              className={clsx("press px-3 py-2.5", tab === c.id ? "bg-ivory text-midnight" : "text-ivory/70")}>
              {c.title === "In the kitchen" ? "Kitchen" : c.title} <span className="tabular-nums">{byCol(c).length}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={toggleSound} aria-pressed={sound}
          className="press ml-auto inline-flex min-h-10 items-center gap-2 border border-ivory/15 px-3 text-xs text-ivory/75 hover:border-gold hover:text-gold">
          {sound ? <Bell size={14} aria-hidden /> : <BellOff size={14} aria-hidden />}
          {sound ? "Sound on" : "Sound off"}
        </button>
      </div>

      {notice && (
        <p role="alert" className="mb-5 flex items-start justify-between gap-4 border border-gold/50 px-4 py-3 text-sm text-gold">
          {notice}
          <button type="button" onClick={() => setNotice(null)} className="press shrink-0 text-xs text-ivory/60">Dismiss</button>
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-3 md:gap-5">
        {COLS.map((c) => {
          const list = byCol(c);
          return (
            <section key={c.id} aria-labelledby={`col-${c.id}`} className={clsx(tab !== c.id && "hidden md:block")}>
              <h2 id={`col-${c.id}`} className="mb-3 hidden items-baseline justify-between border-b border-ivory/10 pb-3 font-sans text-sm md:flex">
                <span className="text-ivory">{c.title}</span>
                <span className={clsx("tabular-nums", c.id === "new" && list.length ? "text-gold" : "text-ivory/45")}>{list.length}</span>
              </h2>
              {list.length === 0 && (
                <p className="border border-dashed border-ivory/10 px-4 py-10 text-center text-sm text-ivory/45">
                  {c.id === "new" ? "No new orders" : c.id === "kitchen" ? "Nothing cooking" : "Nothing waiting"}
                </p>
              )}
              <ul className="grid gap-3">
                {list.map((o) => <Ticket key={o.id} o={o} mins={minutes(o.created_at)} showBranch={showBranch} ctl={ctl} />)}
              </ul>
            </section>
          );
        })}
      </div>

      {finished.length > 0 && (
        <details className="group mt-12 border-t border-ivory/10">
          <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-sm text-ivory/65">
            Finished today ({finished.length}) · {formatNaira(finished.filter((o) => o.status === "delivered").reduce((n, o) => n + o.total_kobo, 0))}
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="divide-y divide-ivory/[0.06]">
            {finished.map((o) => (
              <li key={o.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm">
                <span><span className="tabular-nums text-ivory/60">{o.order_no}</span> · {o.customer_name}{showBranch && o.branch ? ` · ${o.branch.city}` : ""}</span>
                <span className={o.status === "cancelled" ? "text-ivory/45" : "text-ivory/75"}>
                  {stageLabel(o)}{o.cancel_reason ? `: ${o.cancel_reason}` : ""} · {formatNaira(o.total_kobo)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Ticket({ o, mins, showBranch, ctl }: { o: StaffOrder; mins: number | null; showBranch: boolean; ctl: Ctl }) {
  const [, start] = useTransition();
  const busy = ctl.saving.has(o.id);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const late = mins !== null && mins >= (LATE_AFTER[o.status] ?? 999);
  const label = nextLabel(o);

  // The action's revalidatePath sends the fresh board back with its reply, so no
  // second round trip is needed.
  const run = (to: StaffOrder["status"], fn: () => Promise<StaffResult>) => {
    if (busy) return;               // a double tap can't move an order two steps
    setMsg(null);
    ctl.notify(null);
    ctl.setSaving(o.id, true);
    start(async () => {
      ctl.move(o.id, to);
      const res = await fn();
      ctl.setSaving(o.id, false);
      if (!res.ok) ctl.notify(`${o.order_no}: ${res.error}`);
    });
  };

  return (
    <li className={clsx("border bg-ivory/[0.03]", late ? "border-gold" : "border-ivory/12")}>
      <div className={clsx("flex items-start justify-between gap-3 px-4 py-3", late ? "bg-gold text-midnight" : "bg-ivory/[0.06]")}>
        <div className="min-w-0">
          <p className="truncate text-base font-medium">{o.customer_name}</p>
          <p className={clsx("text-xs tabular-nums", late ? "text-midnight/75" : "text-ivory/55")}>
            {o.order_no} · {o.fulfilment === "pickup" ? "Pickup" : `Delivery${o.zone ? `, ${o.zone.name}` : ""}`}
            {showBranch && o.branch ? ` · ${o.branch.city}` : ""}
          </p>
        </div>
        <p className="shrink-0 text-right text-xs tabular-nums">
          <span className="block font-display text-2xl leading-none">{mins === null ? "·" : mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`}</span>
          <span className={late ? "text-midnight/75" : "text-ivory/50"}>{stageLabel(o)}</span>
        </p>
      </div>

      <ul className="space-y-1.5 px-4 pt-3 text-[15px]">
        {o.items.map((it, i) => (
          <li key={i} className="flex gap-3"><span className="w-6 shrink-0 tabular-nums text-gold">{it.qty}×</span><span>{it.name_snapshot}</span></li>
        ))}
      </ul>
      {o.notes && <p className="mx-4 mt-3 border-l-2 border-gold pl-3 text-sm text-ivory">{o.notes}</p>}

      <div className="mt-3 space-y-1 px-4 text-xs text-ivory/60">
        {o.fulfilment === "delivery" && o.address_line && <p>{o.address_line}{o.address_notes ? ` · ${o.address_notes}` : ""}</p>}
        <p>
          {o.payment_status === "paid" ? "Paid online" : o.fulfilment === "pickup" ? "Pays at pickup" : "Pays on delivery"} · <span className="text-ivory">{formatNaira(o.total_kobo)}</span>
          {o.assignee?.full_name ? ` · ${o.assignee.full_name.split(" ")[0]}` : ""}
        </p>
      </div>

      {msg && <p role="alert" className="px-4 pt-3 text-sm text-gold">{msg}</p>}

      {cancelling ? (
        <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-ivory/10 px-4 py-3">
          <label className="block min-w-0 flex-1">
            <span className="text-[10px] tracking-[0.3em] text-gold">REASON</span>
            <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} autoFocus
              className="mt-1 w-full border-b border-ivory/25 bg-transparent py-2 text-sm focus:border-gold focus:outline-none" placeholder="Out of jollof rice" />
          </label>
          <button type="button" disabled={busy} onClick={() => reason.trim().length < 3 ? setMsg("Say why, in a few words.") : run("cancelled", () => cancelOrder(o.id, reason))} className="btn-line min-h-11 px-4 text-gold disabled:opacity-60">Cancel order</button>
          <button type="button" onClick={() => setCancelling(false)} className="press min-h-11 px-2 text-sm text-ivory/60">Keep</button>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2 border-t border-ivory/10 p-3">
          {label && (
            <button type="button" disabled={busy} onClick={() => run(NEXT_STATUS[o.status]!, () => advanceOrder(o.id, o.status as "pending"))}
              className={clsx("min-h-12 flex-1 px-4 disabled:opacity-60", o.status === "pending" ? "btn-gold" : "btn-line")}>
              {label}
            </button>
          )}
          <a href={`tel:${o.phone.replace(/\s/g, "")}`} aria-label={`Call ${o.customer_name}`}
            className="press grid h-12 w-12 shrink-0 place-items-center border border-ivory/15 text-ivory/80 hover:border-gold hover:text-gold">
            <Phone size={16} strokeWidth={1.5} aria-hidden />
          </a>
          <button type="button" onClick={() => setCancelling(true)} className="press min-h-12 shrink-0 px-2 text-xs text-ivory/50 hover:text-ivory">Cancel</button>
        </div>
      )}
    </li>
  );
}
