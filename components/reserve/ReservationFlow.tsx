"use client";

import { usePrefill } from "@/lib/usePrefill";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { clsx } from "clsx";
import { getFreeTimes, requestBooking, type SlotsResult } from "@/app/actions/reservations";
import { bookingDays, type HoursRow } from "@/lib/hours";
import { formatNaira } from "@/lib/money";
import type { BookableExperience, BookingSettings, Branch } from "@/lib/data/public";

type Props = {
  branches: Branch[];
  hours: HoursRow[];
  settings: BookingSettings;
  experiences: BookableExperience[];
  initial: { branch?: string; date?: string; time?: string; guests?: string; experience?: string };
};

const OCCASIONS = [
  ["none", "No occasion"], ["birthday", "Birthday"], ["anniversary", "Anniversary"], ["date_night", "Date night"],
  ["business", "Business"], ["celebration", "Celebration"], ["other", "Something else"],
] as const;

const tag = "text-[10px] tracking-[0.3em] text-gold";
const SHORT_DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fieldBox = "mt-1.5 w-full border-b border-ivory/25 bg-transparent py-3 text-base text-ivory placeholder:text-ivory/40 focus:border-gold focus:outline-none";

const waLink = (b: Branch, line: string) => `https://wa.me/${b.phone.replace(/\D/g, "")}?text=${encodeURIComponent(line)}`;
// Empty until the date is known: formatting a missing date throws and takes the page down.
const longDate = (iso: string) =>
  !iso ? "" : new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export function ReservationFlow({ branches, hours, settings, experiences, initial }: Props) {
  const pathname = usePathname();

  const [branch, setBranch] = useState(branches.some((b) => b.slug === initial.branch) ? initial.branch! : branches[0]?.slug ?? "");
  const [guests, setGuests] = useState(() => Math.min(settings.max_party, Math.max(1, Number(initial.guests) || 2)));
  const [experience, setExperience] = useState<string | null>(experiences.some((e) => e.slug === initial.experience) ? initial.experience! : null);
  const [days, setDays] = useState<ReturnType<typeof bookingDays>>([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState(initial.time ?? "");
  const [slots, setSlots] = useState<SlotsResult | null>(null);
  const [loading, startLoading] = useTransition();
  const reqId = useRef(0);
  const detailsRef = useRef<HTMLDivElement>(null);

  // Days depend on the visitor's clock, so they are worked out after load.
  useEffect(() => {
    const d = bookingDays(hours, 21);
    setDays(d);
    setDate(d.some((x) => x.value === initial.date) ? initial.date! : d[0]?.value ?? "");
  }, [hours, initial.date]);

  const b = branches.find((x) => x.slug === branch) ?? branches[0];
  const exp = experiences.find((e) => e.slug === experience) ?? null;
  const deposit = useMemo(() => {
    let k = exp?.requires_deposit ? settings.deposit_private_kobo : 0;
    if (guests >= settings.large_party) k = Math.max(k, settings.deposit_large_kobo);
    return k;
  }, [exp, guests, settings]);

  // Fetch free times whenever branch, date or party size change. Only the latest answer counts.
  const load = useCallback((br: string, dt: string, g: number) => {
    const id = ++reqId.current;
    setSlots(null);
    startLoading(async () => {
      const res = await getFreeTimes({ branch: br, date: dt, guests: g });
      if (id === reqId.current) setSlots(res);
    });
  }, []);
  useEffect(() => { if (branch && date) load(branch, date, guests); }, [branch, date, guests, load]);

  // Drop a chosen time that is no longer free.
  useEffect(() => {
    if (slots?.ok && time && !slots.times.includes(time)) setTime("");
  }, [slots, time]);

  // Keep the address bar in step, so the page can be refreshed or shared.
  useEffect(() => {
    if (!date) return;
    const q = new URLSearchParams({ branch, date, guests: String(guests) });
    if (time) q.set("time", time);
    if (experience) q.set("experience", experience);
    window.history.replaceState(null, "", `${pathname}?${q}`);
  }, [branch, date, guests, time, experience, pathname]);

  function pickTime(t: string) {
    setTime(t);
    if (window.matchMedia("(max-width: 860px)").matches) {
      requestAnimationFrame(() => detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }

  // ---- details form ----
  const [form, setForm] = useState({ name: "", phone: "", email: "", occasion: "none", requests: "" });
  usePrefill(setForm);  // signed-in guests don't retype their details
  const [fieldError, setFieldError] = useState<{ field?: string; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ ref: string; token: string | null } | null>(null);
  const [depositBlocked, setDepositBlocked] = useState<number | null>(null);
  const keyRef = useRef<string>("");
  const lock = useRef(false);

  // A new idempotency key for each distinct booking, reused for any repeat tap of the same one.
  useEffect(() => { keyRef.current = crypto.randomUUID(); }, [branch, date, time, guests, experience]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setSubmitting(true);
    setFieldError(null);
    const res = await requestBooking({
      branch, date, time, guests, experience,
      name: form.name, phone: form.phone, email: form.email,
      occasion: form.occasion as (typeof OCCASIONS)[number][0], requests: form.requests || undefined, key: keyRef.current,
    });
    if (res.ok) {
      setDone({ ref: res.ref, token: res.token });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (res.kind === "deposit_unavailable") {
      setDepositBlocked(res.amountKobo);
    } else {
      setFieldError({ field: res.kind === "invalid" ? res.field : undefined, message: res.message });
      if (res.message.includes("filled up")) load(branch, date, guests);
      const el = res.kind === "invalid" && res.field ? document.getElementById(`f-${res.field}`) : null;
      el?.focus();
    }
    lock.current = false;
    setSubmitting(false);
  }

  if (done && b) return <Confirmation done={done} b={b} date={date} time={time} guests={guests} exp={exp} name={form.name} />;

  const dayLabel = days.find((d) => d.value === date)?.label ?? "";

  return (
    <div className="grid gap-14 md:grid-cols-12 md:gap-6">
      <div className="min-w-0 md:col-span-7">
        {/* Branch */}
        <fieldset>
          <legend className={tag}>BRANCH</legend>
          <div className="mt-3 grid grid-cols-3 border border-ivory/20">
            {branches.map((x, i) => (
              <button
                key={x.slug} type="button" aria-pressed={x.slug === branch} onClick={() => setBranch(x.slug)}
                className={clsx("press min-h-14 px-2 text-sm md:text-[15px]", i > 0 && "border-l border-ivory/20",
                  x.slug === branch ? "bg-ivory text-midnight" : "text-ivory hover:text-gold")}
              >
                {x.city}
              </button>
            ))}
          </div>
        </fieldset>

        {/* Guests and experience */}
        <div className="mt-9 grid gap-9 sm:grid-cols-2 sm:gap-6">
          <div>
            <p className={tag} id="guests-label">GUESTS</p>
            <div className="mt-3 flex items-center border border-ivory/20" role="group" aria-labelledby="guests-label">
              <button type="button" aria-label="Fewer guests" disabled={guests <= 1} onClick={() => setGuests((g) => Math.max(1, g - 1))}
                className="press h-14 w-14 flex-none text-xl disabled:opacity-30">−</button>
              <output aria-live="polite" className="flex-1 text-center tabular-nums">{guests} {guests === 1 ? "guest" : "guests"}</output>
              <button type="button" aria-label="More guests" disabled={guests >= settings.max_party} onClick={() => setGuests((g) => Math.min(settings.max_party, g + 1))}
                className="press h-14 w-14 flex-none text-xl disabled:opacity-30">+</button>
            </div>
            {guests >= settings.max_party && b && (
              <p className="mt-2 text-[13px] text-taupe">
                More than {settings.max_party}? <a className="lnk text-ivory" href={waLink(b, `Hello AURÉLLE ${b.city}, I would like to book for a large group.`)} target="_blank" rel="noopener noreferrer">WhatsApp the {b.city} team</a>.
              </p>
            )}
          </div>
          <label className="block">
            <span className={tag}>EXPERIENCE</span>
            <select value={experience ?? ""} onChange={(e) => setExperience(e.target.value || null)}
              className="mt-3 h-14 w-full border border-ivory/20 bg-midnight px-4 text-base text-ivory focus:border-gold focus:outline-none [color-scheme:dark]">
              <option value="">Table for dining</option>
              {experiences.filter((e) => e.slug !== "everyday-fine-dining").map((e) => (
                <option key={e.slug} value={e.slug}>{e.title}{e.requires_deposit ? ", deposit" : ""}</option>
              ))}
            </select>
          </label>
        </div>

        {/* Date strip */}
        <div className="mt-9">
          <p className={tag}>DATE</p>
          <div className="no-scrollbar -mx-[22px] mt-3 flex snap-x scroll-px-[22px] gap-2 overflow-x-auto px-[22px] md:mx-0 md:scroll-px-0 md:px-0" role="radiogroup" aria-label="Date">
            {days.length === 0 && Array.from({ length: 7 }, (_, i) => <span key={i} className="skeleton h-[68px] w-[60px] flex-none" />)}
            {days.map((d) => {
              const [dow, rest] = d.label.split(", ");
              return (
                <button
                  key={d.value} type="button" role="radio" aria-checked={d.value === date} onClick={() => setDate(d.value)}
                  className={clsx("press flex h-[68px] w-[64px] flex-none snap-start flex-col items-center justify-center border text-center",
                    d.value === date ? "border-ivory bg-ivory text-midnight" : "border-ivory/20 hover:border-gold")}
                >
                  <span className="text-[10px] uppercase tracking-[0.14em] opacity-70">{dow === "Tomorrow" ? SHORT_DOW[new Date(`${d.value}T00:00:00Z`).getUTCDay()] : dow}</span>
                  <span className="font-display text-[22px] leading-none">{rest.split(" ")[0]}</span>
                  <span className="text-[10px] uppercase tracking-[0.14em] opacity-70">{rest.split(" ")[1]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Times */}
        <div className="mt-9">
          <div className="flex items-baseline justify-between gap-4">
            <p className={tag}>TIME</p>
            {dayLabel && <p className="text-[13px] text-taupe">{b?.city} · {dayLabel}</p>}
          </div>
          <div className="mt-3 min-h-[120px]" aria-busy={loading}>
            {(!slots || loading) && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {Array.from({ length: 8 }, (_, i) => <span key={i} className="skeleton h-12" />)}
              </div>
            )}
            {slots && !loading && !slots.ok && <p role="alert" className="text-sm text-taupe">{slots.message}</p>}
            {slots && !loading && slots.ok && slots.times.length > 0 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Time">
                {slots.times.map((t) => (
                  <button key={t} type="button" role="radio" aria-checked={t === time} onClick={() => pickTime(t)}
                    className={clsx("press h-12 border text-[15px] tabular-nums",
                      t === time ? "border-ivory bg-ivory text-midnight" : "border-ivory/25 hover:border-gold")}>
                    {t}
                  </button>
                ))}
              </div>
            )}
            {slots && !loading && slots.ok && slots.times.length === 0 && b && (
              <div className="border border-ivory/15 p-5">
                <p>No tables left for {guests} in {b.city} on {longDate(date)}.</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {slots.next && days.some((d) => d.value === slots.next!.date) && (
                    <button type="button" onClick={() => setDate(slots.next!.date)} className="btn-line min-h-11 px-5">
                      Next free: {longDate(slots.next.date)}, from {slots.next.first}
                    </button>
                  )}
                  <a href={waLink(b, `Hello AURÉLLE ${b.city}, is there a table for ${guests} on ${longDate(date)}?`)} target="_blank" rel="noopener noreferrer" className="lnk eyebrow">
                    Ask on WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>
          {deposit > 0 && (
            <p className="mt-5 border-l-2 border-gold pl-4 text-sm text-ivory/85">
              {exp?.requires_deposit ? exp.title : `Tables of ${settings.large_party} or more`} pay a refundable {formatNaira(deposit)} deposit to confirm the booking.
            </p>
          )}
        </div>

        {/* Details */}
        {time && date && (
          <div ref={detailsRef} className="mt-14 scroll-mt-6 border-t border-ivory/15 pt-10">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display text-[32px] font-light leading-tight md:text-[40px]">Your details</h2>
              <p className="text-sm text-taupe tabular-nums">{b?.city} · {longDate(date)} · {time} · {guests} {guests === 1 ? "guest" : "guests"}</p>
            </div>

            {depositBlocked != null && b ? (
              <div role="status" className="mt-8 border border-gold/40 p-6">
                <p className="font-display text-2xl">Deposit of {formatNaira(depositBlocked)}</p>
                <p className="mt-2 text-taupe">Online deposit payment is coming soon. To book this table now, message or call the {b.city} team and they will arrange the deposit with you.</p>
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
                  <a href={waLink(b, `Hello AURÉLLE ${b.city}, I would like to book a table for ${guests} on ${longDate(date)} at ${time}.`)} target="_blank" rel="noopener noreferrer" className="btn-gold min-h-12">WhatsApp {b.city}</a>
                  <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="lnk eyebrow self-center">Call {b.phone}</a>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="mt-8 grid gap-7 sm:grid-cols-2 sm:gap-x-6">
                <label className="block sm:col-span-2">
                  <span className={tag}>FULL NAME</span>
                  <input id="f-name" name="name" autoComplete="name" required value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={fieldError?.field === "name"}
                    className={fieldBox} placeholder="Adaeze Okafor" />
                </label>
                <label className="block">
                  <span className={tag}>PHONE</span>
                  <input id="f-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-invalid={fieldError?.field === "phone"}
                    className={fieldBox} placeholder="0803 000 0000" />
                </label>
                <label className="block">
                  <span className={tag}>EMAIL</span>
                  <input id="f-email" name="email" type="email" autoComplete="email" spellCheck={false} required value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })} aria-invalid={fieldError?.field === "email"}
                    className={fieldBox} placeholder="you@example.com" />
                </label>
                <label className="block">
                  <span className={tag}>OCCASION</span>
                  <select name="occasion" value={form.occasion} onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                    className={`${fieldBox} bg-midnight [color-scheme:dark]`}>
                    {OCCASIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </label>
                <label className="block sm:col-span-2">
                  <span className={tag}>REQUESTS <span className="text-taupe">(OPTIONAL)</span></span>
                  <textarea id="f-requests" name="requests" rows={3} maxLength={1000} value={form.requests}
                    onChange={(e) => setForm({ ...form, requests: e.target.value })}
                    className={`${fieldBox} resize-none`} placeholder="Allergies, a high chair, a quiet corner…" />
                </label>
                {fieldError && <p role="alert" className="text-sm text-[#e6a894] sm:col-span-2">{fieldError.message}</p>}
                <div className="flex flex-wrap items-center gap-6 sm:col-span-2">
                  <button type="submit" disabled={submitting} className="btn-gold min-h-14 px-10 disabled:opacity-70">
                    {submitting ? "Sending…" : deposit > 0 ? `Continue to deposit` : "Request booking"}
                  </button>
                  <p className="text-[13px] text-taupe">You’ll get a booking number and a link to track it.</p>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {b && <BranchCard b={b} hours={hours} settings={settings} />}
    </div>
  );
}

function BranchCard({ b, hours, settings }: { b: Branch; hours: HoursRow[]; settings: BookingSettings }) {
  const row = (d: number) => hours.find((h) => h.weekday === d);
  const line = (d: number) => {
    const r = row(d);
    return !r || r.is_closed || !r.opens_at || !r.closes_at ? "Closed" : `${r.opens_at.slice(0, 5)} to ${r.closes_at.slice(0, 5)}`;
  };
  const directions = b.maps_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`AURÉLLE ${b.street}, ${b.area}`)}`;
  return (
    <aside className="min-w-0 md:sticky md:top-8 md:col-span-4 md:col-start-9 md:self-start">
      <div className="border border-ivory/12 bg-[#17120f] p-6 md:p-7">
        <p className={tag}>THE {b.city.toUpperCase()} ROOM</p>
        <p className="mt-3 font-display text-[34px] font-light leading-none">{b.city}</p>
        <p className="mt-3 text-sm leading-relaxed text-taupe">{b.street}<br />{b.area}</p>
        <dl className="mt-5 space-y-2 border-t border-ivory/12 pt-5 text-sm">
          <div className="flex justify-between gap-4"><dt>Monday to Thursday</dt><dd className="text-taupe tabular-nums">{line(1)}</dd></div>
          <div className="flex justify-between gap-4"><dt>Friday and Saturday</dt><dd className="text-taupe tabular-nums">{line(5)}</dd></div>
          <div className="flex justify-between gap-4"><dt>Sunday</dt><dd className="text-taupe tabular-nums">{line(0)}</dd></div>
        </dl>
        <div className="eyebrow mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-ivory/12 pt-5 text-[11px] tracking-[0.2em]">
          <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="lnk inline-flex min-h-11 items-center">Call</a>
          <a href={waLink(b, `Hello AURÉLLE ${b.city}, I have a question about booking.`)} target="_blank" rel="noopener noreferrer" className="lnk inline-flex min-h-11 items-center">WhatsApp</a>
          <a href={directions} target="_blank" rel="noopener noreferrer" className="lnk inline-flex min-h-11 items-center">Directions</a>
        </div>
      </div>
      <div className="mt-6 px-1">
        <p className={tag}>GOOD TO KNOW</p>
        <ul className="mt-3 space-y-2.5 text-sm text-taupe">
          <li>Book up to {settings.window_days} days ahead, and at least {settings.lead_minutes} minutes before you arrive.</li>
          <li>Tables of {settings.large_party} or more and Private Dining pay a refundable deposit.</li>
          <li>Online booking is for up to {settings.max_party} guests. For more, message the branch.</li>
        </ul>
      </div>
    </aside>
  );
}

function Confirmation({ done, b, date, time, guests, exp, name }: {
  done: { ref: string; token: string | null }; b: Branch; date: string; time: string; guests: number; exp: BookableExperience | null; name: string;
}) {
  // A calendar file built in the browser, so the guest can save the booking.
  const ics = useMemo(() => {
    const start = new Date(`${date}T${time}:00+01:00`);
    const end = new Date(start.getTime() + 2 * 3600_000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const body = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AURELLE//Reservations//EN", "BEGIN:VEVENT",
      `UID:${done.ref}@aurelle`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
      `SUMMARY:AURÉLLE ${b.city}, table for ${guests}`, `LOCATION:${b.street}\\, ${b.area}`,
      `DESCRIPTION:Booking ${done.ref}`, "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
  }, [date, time, guests, b, done.ref]);

  return (
    <div className="mx-auto max-w-[640px] text-center">
      <p className={tag}>REQUEST RECEIVED</p>
      <h2 className="mt-4 font-display text-[44px] font-light leading-none md:text-[64px]">Thank you, {name.split(" ")[0]}.</h2>
      <p className="mt-5 text-taupe">Your table is requested and waiting for the {b.city} team to confirm. Keep your booking number.</p>
      <div className="mt-10 border border-ivory/15 bg-[#17120f] p-6 text-left md:p-8">
        <div className="flex items-baseline justify-between gap-4 border-b border-ivory/12 pb-5">
          <span className={tag}>BOOKING</span>
          <span className="font-display text-[28px] tabular-nums">{done.ref}</span>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-y-4 text-sm">
          <dt className="text-taupe">Branch</dt><dd className="text-right">{b.city}, {b.street}</dd>
          <dt className="text-taupe">Date</dt><dd className="text-right">{longDate(date)}</dd>
          <dt className="text-taupe">Time</dt><dd className="text-right tabular-nums">{time}</dd>
          <dt className="text-taupe">Guests</dt><dd className="text-right">{guests}</dd>
          {exp && <><dt className="text-taupe">Experience</dt><dd className="text-right">{exp.title}</dd></>}
          <dt className="text-taupe">Status</dt><dd className="text-right text-gold">Pending confirmation</dd>
        </dl>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
        {done.token && <Link href={`/track/reservation/${done.token}`} className="btn-gold min-h-14">Track this booking</Link>}
        <a href={ics} download={`aurelle-${done.ref}.ics`} className="lnk eyebrow">Add to calendar</a>
        <Link href="/menu" className="lnk eyebrow">See the menu</Link>
      </div>
      {done.token && <p className="mt-6 text-[13px] text-taupe">Save the tracking link: it is the only way to see this booking without an account.</p>}
    </div>
  );
}
