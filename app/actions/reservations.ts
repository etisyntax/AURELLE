"use server";

import { z } from "zod";
import { supabasePublic } from "@/lib/supabase/public";
import { supabaseServer } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { getBookableExperiences, getBookingSettings } from "@/lib/data/public";

const slug = z.string().regex(/^[a-z0-9-]{1,40}$/);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const hhmm = z.string().regex(/^\d{2}:\d{2}$/);

const slotsInput = z.object({ branch: slug, date: isoDate, guests: z.number().int().min(1).max(50) });

export type SlotsResult =
  | { ok: true; times: string[]; next?: { date: string; first: string } }
  | { ok: false; message: string };

async function freeTimes(branch: string, date: string, guests: number) {
  const { data, error } = await supabasePublic().rpc("get_available_slots", { p_date: date, p_guests: guests, p_branch: branch });
  if (error) throw error;
  return (data ?? []).filter((r: { available: boolean }) => r.available).map((r: { slot_time: string }) => r.slot_time.slice(0, 5));
}

/**
 * Free times for one branch, date and party size. Only yes or no per slot ever
 * leaves the database, never how many seats are left. When a day is full, it
 * also looks ahead up to 14 days for the next date with a table.
 */
export async function getFreeTimes(input: z.infer<typeof slotsInput>): Promise<SlotsResult> {
  const parsed = slotsInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Please check your choices." };
  const { branch, date, guests } = parsed.data;
  try {
    const times = await freeTimes(branch, date, guests);
    if (times.length) return { ok: true, times };
    const start = new Date(`${date}T00:00:00Z`);
    for (let i = 1; i <= 14; i++) {
      const d = new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10);
      const later = await freeTimes(branch, d, guests);
      if (later.length) return { ok: true, times: [], next: { date: d, first: later[0] } };
    }
    return { ok: true, times: [] };
  } catch (e) {
    console.error("[reservations] slots", e instanceof Error ? e.message : e);
    return { ok: false, message: friendlyError(e instanceof Error ? e.message : String(e)) };
  }
}

const bookingInput = z.object({
  branch: slug,
  date: isoDate,
  time: hhmm,
  guests: z.number().int().min(1).max(50),
  experience: slug.nullable(),
  name: z.string().trim().min(2, "Please enter your full name.").max(120),
  phone: z.string().trim().refine((v) => v.replace(/\D/g, "").length >= 10, "Please enter a valid phone number."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254),
  occasion: z.enum(["none", "birthday", "anniversary", "date_night", "business", "celebration", "other"]),
  requests: z.string().trim().max(1000, "Please keep special requests under 1,000 characters.").optional(),
  key: z.string().uuid(),
});

export type BookingResult =
  | { ok: true; ref: string; token: string | null }
  | { ok: false; kind: "invalid"; field?: string; message: string }
  | { ok: false; kind: "deposit_unavailable"; amountKobo: number }
  | { ok: false; kind: "error"; message: string };

/**
 * Creates the booking. The same key from a double tap returns the same booking.
 * Bookings that need a deposit are only taken once online payment is switched
 * on, so no table is held for a deposit nobody can pay.
 */
export async function requestBooking(input: z.infer<typeof bookingInput>): Promise<BookingResult> {
  const parsed = bookingInput.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, kind: "invalid", field: String(issue.path[0] ?? ""), message: issue.message };
  }
  const b = parsed.data;

  const [settings, experiences] = await Promise.all([getBookingSettings(), getBookableExperiences()]);
  const exp = experiences.find((e) => e.slug === b.experience);
  let deposit = 0;
  if (exp?.requires_deposit) deposit = settings.deposit_private_kobo;
  if (b.guests >= settings.large_party) deposit = Math.max(deposit, settings.deposit_large_kobo);
  if (deposit > 0 && !process.env.PAYSTACK_SECRET_KEY) {
    return { ok: false, kind: "deposit_unavailable", amountKobo: deposit };
  }

  try {
    const db = await supabaseServer();
    const { data, error } = await db.rpc("create_reservation", {
      p_date: b.date, p_slot: b.time, p_guests: b.guests, p_name: b.name, p_email: b.email, p_phone: b.phone,
      p_occasion: b.occasion, p_requests: b.requests || null, p_experience_slug: b.experience,
      p_idempotency_key: b.key, p_branch: b.branch,
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error("no_row");
    return { ok: true, ref: row.ref_no, token: row.track_token ?? null };
  } catch (e) {
    const raw = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
    console.error("[reservations] create", raw);
    return { ok: false, kind: "error", message: friendlyError(raw) };
  }
}
