// Opening hours maths, shared by the server and the browser.
// Nigeria is on West Africa Time all year (UTC+1, no daylight saving), so a
// fixed one-hour offset is exact and avoids time-zone libraries.

export type HoursRow = { weekday: number; opens_at: string | null; closes_at: string | null; is_closed: boolean };

const WAT_OFFSET_MS = 60 * 60 * 1000;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** How far ahead a table must be booked, matching restaurant_settings.reservation_lead_minutes. */
export const RESERVATION_LEAD_MIN = 90;
/** Last seating is this long before closing. */
export const LAST_SEATING_BEFORE_CLOSE_MIN = 90;

/** The current moment as a Date whose UTC fields read as Lagos wall time. */
export function lagosNow(now: Date = new Date()) {
  return new Date(now.getTime() + WAT_OFFSET_MS);
}

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const rowFor = (rows: HoursRow[], weekday: number) => rows.find((r) => r.weekday === weekday);

export type OpenStatus = { open: boolean; closes?: string; next?: string };

/** Is the restaurant open right now, and if not, when does it open next? */
export function openStatus(rows: HoursRow[], now: Date = new Date()): OpenStatus {
  const l = lagosNow(now);
  const nowMin = l.getUTCHours() * 60 + l.getUTCMinutes();
  const today = rowFor(rows, l.getUTCDay());
  if (today && !today.is_closed && today.opens_at && today.closes_at) {
    const o = toMin(today.opens_at), c = toMin(today.closes_at);
    if (nowMin >= o && nowMin < c) return { open: true, closes: hhmm(c) };
    if (nowMin < o) return { open: false, next: `today at ${hhmm(o)}` };
  }
  for (let i = 1; i <= 7; i++) {
    const wd = (l.getUTCDay() + i) % 7;
    const r = rowFor(rows, wd);
    if (r && !r.is_closed && r.opens_at) {
      return { open: false, next: `${i === 1 ? "tomorrow" : DAY_NAMES[wd]} at ${hhmm(toMin(r.opens_at))}` };
    }
  }
  return { open: false };
}

export type BookingDay = { value: string; label: string; short: string; slots: string[] };

/**
 * The next `count` days that still have bookable times, each with its 30 minute
 * slots. Today drops slots inside the booking lead time. Real availability
 * (tables left) is checked by the database on the reservations page.
 */
export function bookingDays(rows: HoursRow[], count = 14, now: Date = new Date()): BookingDay[] {
  const l = lagosNow(now);
  const nowMin = l.getUTCHours() * 60 + l.getUTCMinutes();
  const days: BookingDay[] = [];
  for (let i = 0; days.length < count && i < count + 7; i++) {
    const d = new Date(Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate() + i));
    const r = rowFor(rows, d.getUTCDay());
    if (!r || r.is_closed || !r.opens_at || !r.closes_at) continue;
    const first = toMin(r.opens_at), last = toMin(r.closes_at) - LAST_SEATING_BEFORE_CLOSE_MIN;
    const slots: string[] = [];
    for (let m = first; m <= last; m += 30) if (i > 0 || m >= nowMin + RESERVATION_LEAD_MIN) slots.push(hhmm(m));
    if (!slots.length) continue;
    const dm = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
    const prefix = i === 0 ? "Today" : i === 1 ? "Tomorrow" : SHORT_DAYS[d.getUTCDay()];
    days.push({ value: d.toISOString().slice(0, 10), label: `${prefix}, ${dm}`, short: i <= 1 ? prefix : `${SHORT_DAYS[d.getUTCDay()]} ${dm}`, slots });
  }
  return days;
}

/** Picks 19:00 if offered, else the nearest later slot, else the last one. */
export function defaultSlot(slots: string[]) {
  return slots.find((s) => s >= "19:00") ?? slots[slots.length - 1] ?? "";
}
