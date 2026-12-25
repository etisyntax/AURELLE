import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { lagosNow } from "@/lib/hours";
import type { SessionProfile } from "@/lib/auth/guards";

// Reads for the staff screens. Every query runs as the signed-in staff member,
// so Row Level Security decides what comes back: a branch's staff only ever get
// their own kitchen's bookings and orders, whatever the URL says.

export type StaffBranch = { id: string; slug: string; city: string };

export type Scope = {
  branches: StaffBranch[];
  /** The kitchen being shown, or null for all of them. */
  branch: StaffBranch | null;
  /** True when this person may switch between kitchens (admin, or staff with no fixed branch). */
  canSwitch: boolean;
};

export async function getScope(profile: SessionProfile, requested?: string): Promise<Scope> {
  const db = await supabaseServer();
  const { data } = await db.from("branches").select("id, slug, city").eq("is_active", true).order("sort_order");
  const branches = (data ?? []) as StaffBranch[];
  if (profile.role === "staff" && profile.branch_id) {
    return { branches, branch: branches.find((b) => b.id === profile.branch_id) ?? null, canSwitch: false };
  }
  return { branches, branch: branches.find((b) => b.slug === requested) ?? null, canSwitch: true };
}

export function lagosToday(offsetDays = 0) {
  const d = lagosNow();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export type StaffBooking = {
  id: string; ref_no: string; name: string; phone: string; email: string;
  reservation_date: string; slot_time: string; guests: number; occasion: string;
  special_requests: string | null; staff_notes: string | null;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  deposit_required: boolean; deposit_amount_kobo: number; deposit_payment_status: string;
  created_at: string;
  experience: { title: string } | null;
  branch: { city: string; slug: string } | null;
};

export async function getBookings(date: string, branchId: string | null): Promise<StaffBooking[]> {
  const db = await supabaseServer();
  let q = db.from("reservations")
    .select("id, ref_no, name, phone, email, reservation_date, slot_time, guests, occasion, special_requests, staff_notes, status, deposit_required, deposit_amount_kobo, deposit_payment_status, created_at, experience:experiences(title), branch:branches(city, slug)")
    .eq("reservation_date", date)
    .order("slot_time")
    .order("created_at");
  if (branchId) q = q.eq("branch_id", branchId);
  const { data, error } = await q;
  if (error) throw new Error(`Bookings failed to load: ${error.message}`);
  return (data ?? []) as unknown as StaffBooking[];
}

/** Bookings per day for the date strip: { "2026-12-26": { bookings: 4, pending: 1 } } */
export async function getBookingCounts(from: string, to: string, branchId: string | null) {
  const db = await supabaseServer();
  let q = db.from("reservations").select("reservation_date, status").gte("reservation_date", from).lte("reservation_date", to).in("status", ["pending", "confirmed"]);
  if (branchId) q = q.eq("branch_id", branchId);
  const { data } = await q;
  const out: Record<string, { bookings: number; pending: number }> = {};
  for (const r of data ?? []) {
    const c = (out[r.reservation_date] ??= { bookings: 0, pending: 0 });
    c.bookings += 1;
    if (r.status === "pending") c.pending += 1;
  }
  return out;
}

export type StaffOrder = {
  id: string; order_no: string; customer_name: string; phone: string;
  fulfilment: "delivery" | "pickup"; address_line: string | null; address_notes: string | null;
  total_kobo: number; payment_method: "cash" | "paystack"; payment_status: string;
  status: "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled";
  notes: string | null; cancel_reason: string | null; created_at: string; updated_at: string;
  items: { name_snapshot: string; qty: number }[];
  zone: { name: string } | null;
  branch: { city: string; slug: string } | null;
  assignee: { full_name: string | null } | null;
};

export async function getOrders(branchId: string | null): Promise<StaffOrder[]> {
  const db = await supabaseServer();
  // Everything still open, plus whatever finished since midnight in Lagos.
  const midnightUtc = new Date(`${lagosToday()}T00:00:00+01:00`).toISOString();
  let q = db.from("orders")
    .select("id, order_no, customer_name, phone, fulfilment, address_line, address_notes, total_kobo, payment_method, payment_status, status, notes, cancel_reason, created_at, updated_at, items:order_items(name_snapshot, qty), zone:delivery_zones(name), branch:branches(city, slug), assignee:profiles!orders_assigned_to_fkey(full_name)")
    .or(`status.in.(pending,confirmed,preparing,ready),updated_at.gte.${midnightUtc}`)
    .order("created_at", { ascending: true })
    .limit(200);
  if (branchId) q = q.eq("branch_id", branchId);
  const { data, error } = await q;
  if (error) throw new Error(`Orders failed to load: ${error.message}`);
  return (data ?? []) as unknown as StaffOrder[];
}

export type StaffDish = {
  id: string; name: string; price_kobo: number; category_id: string;
  /** Taken off the menu by the admin, everywhere. */
  on_menu: boolean;
  /** Sold out today at the kitchen being shown. */
  sold_out: boolean;
};

export async function getStaffMenu(branchId: string) {
  const db = await supabaseServer();
  const [cats, items, out] = await Promise.all([
    db.from("menu_categories").select("id, name").order("sort_order"),
    db.from("menu_items").select("id, name, price_kobo, is_available, category_id").order("sort_order"),
    db.from("menu_item_sold_out").select("menu_item_id").eq("branch_id", branchId).eq("sold_out_on", lagosToday()),
  ]);
  if (items.error) throw new Error(`Menu failed to load: ${items.error.message}`);
  const soldOut = new Set((out.data ?? []).map((r) => r.menu_item_id as string));
  return {
    categories: (cats.data ?? []) as { id: string; name: string }[],
    items: (items.data ?? []).map((i) => ({
      id: i.id, name: i.name, price_kobo: i.price_kobo, category_id: i.category_id,
      on_menu: i.is_available, sold_out: soldOut.has(i.id),
    })) as StaffDish[],
  };
}
