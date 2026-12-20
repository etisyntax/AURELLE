// Everything is shown in West Africa Time, whatever timezone the visitor's phone uses.
export const RESTAURANT_TZ = "Africa/Lagos";

export function formatSlot(time: string) {
  // "19:30:00" -> "7:30 PM"
  const [h, m] = time.split(":").map(Number);
  const d = new Date(Date.UTC(2000, 0, 1, h, m));
  return new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(d);
}

export function formatDateWAT(value: string | Date, opts: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  return new Intl.DateTimeFormat("en-NG", { ...opts, timeZone: RESTAURANT_TZ }).format(new Date(value));
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
