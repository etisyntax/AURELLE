"use client";

import { useEffect, useState, useTransition } from "react";
import { clsx } from "clsx";
import { Phone, ChevronDown } from "lucide-react";
import { formatSlot } from "@/lib/time";
import { formatNaira } from "@/lib/money";
import type { StaffBooking } from "@/lib/data/staff";
import { advanceBooking, cancelBooking, saveBookingNote, type StaffResult } from "@/app/actions/staff";

const OCCASION: Record<string, string> = {
  birthday: "Birthday", anniversary: "Anniversary", date_night: "Date night",
  business: "Business", celebration: "Celebration", other: "Occasion",
};

const STATUS: Record<StaffBooking["status"], string> = {
  pending: "To confirm", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled",
};

export function BookingList({ bookings, showBranch }: { bookings: StaffBooking[]; showBranch: boolean }) {
  const active = bookings.filter((b) => b.status === "pending" || b.status === "confirmed");
  const done = bookings.filter((b) => b.status === "completed" || b.status === "cancelled");

  const slots = new Map<string, StaffBooking[]>();
  for (const b of active) {
    const list = slots.get(b.slot_time) ?? [];
    list.push(b);
    slots.set(b.slot_time, list);
  }

  if (!bookings.length) {
    return <p className="border-t border-ivory/10 py-16 text-center text-ivory/55">No bookings for this day yet.</p>;
  }

  return (
    <div>
      {active.length === 0 && <p className="border-t border-ivory/10 py-10 text-center text-ivory/55">Nothing left to seat for this day.</p>}
      {[...slots.entries()].map(([slot, list]) => (
        <section key={slot} className="grid border-t border-ivory/10 md:grid-cols-[120px_1fr]">
          <h3 className="pb-1 pt-5 font-sans text-sm tabular-nums text-gold md:pb-5">
            {formatSlot(slot)}
            <span className="ml-2 text-ivory/45 md:ml-0 md:block md:pt-1 md:text-xs">{list.reduce((n, b) => n + b.guests, 0)} guests</span>
          </h3>
          <ul>
            {list.map((b) => <BookingRow key={b.id} b={b} showBranch={showBranch} />)}
          </ul>
        </section>
      ))}

      {done.length > 0 && (
        <details className="group mt-10 border-t border-ivory/10">
          <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-sm text-ivory/65">
            Completed and cancelled ({done.length})
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="opacity-70">
            {done.map((b) => <BookingRow key={b.id} b={b} showBranch={showBranch} />)}
          </ul>
        </details>
      )}
    </div>
  );
}

function BookingRow({ b: fromServer, showBranch }: { b: StaffBooking; showBranch: boolean }) {
  const [busy, start] = useTransition();
  // Show the new status the moment it's tapped; the server's answer replaces it.
  const [override, setOverride] = useState<StaffBooking["status"] | null>(null);
  useEffect(() => setOverride(null), [fromServer.status]);
  const b = override ? { ...fromServer, status: override } : fromServer;
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"idle" | "cancel">("idle");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState(b.staff_notes ?? "");
  const [msg, setMsg] = useState<string | null>(null);

  const run = (fn: () => Promise<StaffResult>, opts: { to?: StaffBooking["status"]; after?: () => void } = {}) => {
    if (busy) return;               // one tap, one save
    setMsg(null);
    if (opts.to) setOverride(opts.to);
    start(async () => {
      const res = await fn();       // revalidatePath brings the fresh list back with the reply
      if (!res.ok) { setOverride(null); setMsg(res.error); }
      else opts.after?.();
    });
  };

  const live = b.status === "pending" || b.status === "confirmed";
  const depositOwed = b.deposit_required && b.deposit_payment_status !== "paid";

  return (
    <li className="border-t border-ivory/[0.06] py-5 first:border-t-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0 sm:flex-1">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-lg text-ivory">{b.name}</span>
            <span className="text-sm tabular-nums text-ivory/70">{b.guests} {b.guests === 1 ? "guest" : "guests"}</span>
            {b.occasion !== "none" && <span className="text-xs text-gold">{OCCASION[b.occasion]}</span>}
            {showBranch && b.branch && <span className="text-xs text-ivory/50">{b.branch.city}</span>}
          </p>
          <p className="mt-1 text-xs text-ivory/50">
            {b.ref_no}
            {b.experience ? ` · ${b.experience.title}` : ""}
            {b.deposit_required ? ` · Deposit ${formatNaira(b.deposit_amount_kobo)} ${depositOwed ? "not paid" : "paid"}` : ""}
          </p>
          {b.special_requests && <p className="mt-2 max-w-prose text-sm text-ivory/80">“{b.special_requests}”</p>}
          {b.staff_notes && !open && <p className="mt-2 whitespace-pre-line text-xs text-taupe">Team note: {b.staff_notes}</p>}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className={clsx("mr-auto text-xs sm:mr-2", b.status === "pending" ? "text-gold" : "text-ivory/55")}>{STATUS[b.status]}</span>
          <a href={`tel:${b.phone.replace(/\s/g, "")}`} aria-label={`Call ${b.name}`}
            className="press grid h-12 w-12 place-items-center border border-ivory/15 text-ivory/80 hover:border-gold hover:text-gold">
            <Phone size={16} strokeWidth={1.5} aria-hidden />
          </a>
          {b.status === "pending" && (
            <button type="button" disabled={busy} onClick={() => run(() => advanceBooking(b.id, "pending"), { to: "confirmed" })}
              className="btn-gold h-10 px-5 disabled:opacity-60">Confirm</button>
          )}
          {b.status === "confirmed" && (
            <button type="button" disabled={busy} onClick={() => run(() => advanceBooking(b.id, "confirmed"), { to: "completed" })}
              className="btn-line h-10 px-5 disabled:opacity-60">Seated</button>
          )}
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="More"
            className="press grid h-12 w-12 place-items-center text-ivory/60 hover:text-ivory">
            <ChevronDown size={18} className={clsx("transition-transform duration-200", open && "rotate-180")} aria-hidden />
          </button>
        </div>
      </div>

      {msg && <p role="alert" className="mt-3 text-sm text-gold">{msg}</p>}

      {open && (
        <div className="mt-4 grid gap-5 border-l border-gold/40 pl-4 md:grid-cols-[1fr_auto] md:items-end">
          <label className="block">
            <span className="text-[10px] tracking-[0.3em] text-gold">TEAM NOTE</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000}
              className="mt-1.5 w-full resize-none border-b border-ivory/25 bg-transparent py-2 text-sm focus:border-gold focus:outline-none"
              placeholder="Window table, regular guest, allergy checked…" />
            <span className="mt-1 block text-xs text-ivory/45">{b.email} · {b.phone}</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy || note === (b.staff_notes ?? "")} onClick={() => run(() => saveBookingNote(b.id, note))}
              className="btn-line h-10 px-4 disabled:opacity-40">Save note</button>
            {live && mode === "idle" && (
              <button type="button" onClick={() => setMode("cancel")} className="press min-h-12 px-4 text-sm text-ivory/60 underline-offset-4 hover:text-ivory hover:underline">Cancel booking</button>
            )}
          </div>
          {live && mode === "cancel" && (
            <div className="flex flex-wrap items-end gap-3 md:col-span-2">
              <label className="block min-w-[220px] flex-1">
                <span className="text-[10px] tracking-[0.3em] text-gold">REASON</span>
                <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} autoFocus
                  className="mt-1.5 w-full border-b border-ivory/25 bg-transparent py-2 text-sm focus:border-gold focus:outline-none"
                  placeholder="Guest called to cancel" />
              </label>
              <button type="button" disabled={busy} onClick={() => reason.trim().length < 3 ? setMsg("Say why, in a few words.") : run(() => cancelBooking(b.id, reason), { to: "cancelled", after: () => { setMode("idle"); setOpen(false); } })}
                className="btn-line h-10 px-4 text-gold disabled:opacity-60">Cancel it</button>
              <button type="button" onClick={() => setMode("idle")} className="press min-h-12 px-3 text-sm text-ivory/60">Keep</button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
