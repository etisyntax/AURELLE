import "server-only";
import { supabaseServer } from "@/lib/supabase/server";

// A signed-in person's own bookings and orders. Filtered by their id on purpose:
// for staff and admins, RLS also allows other guests' rows, which must never
// appear on a personal account page.

export type MyBooking = {
  id: string; ref_no: string; reservation_date: string; slot_time: string; guests: number;
  status: "pending" | "confirmed" | "cancelled" | "completed"; occasion: string; special_requests: string | null;
  deposit_required: boolean; deposit_amount_kobo: number; deposit_payment_status: string;
  experience: { title: string } | null;
  branch: { city: string; street: string; area: string; phone: string; maps_url: string | null } | null;
};

export type MyOrder = {
  id: string; order_no: string; created_at: string; fulfilment: "delivery" | "pickup";
  status: "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled";
  total_kobo: number; delivery_fee_kobo: number; payment_status: string; address_line: string | null;
  zone: { name: string } | null; branch: { city: string; slug: string; phone: string } | null;
  items: { menu_item_id: string | null; name_snapshot: string; qty: number; unit_price_kobo: number; line_total_kobo: number }[];
};

export async function getMyBookings(userId: string): Promise<MyBooking[]> {
  const db = await supabaseServer();
  const { data, error } = await db.from("reservations")
    .select("id, ref_no, reservation_date, slot_time, guests, status, occasion, special_requests, deposit_required, deposit_amount_kobo, deposit_payment_status, experience:experiences(title), branch:branches(city, street, area, phone, maps_url)")
    .eq("user_id", userId)
    .order("reservation_date", { ascending: false }).order("slot_time", { ascending: false }).limit(100);
  if (error) throw new Error(`Bookings failed to load: ${error.message}`);
  return (data ?? []) as unknown as MyBooking[];
}

export async function getMyOrders(userId: string): Promise<MyOrder[]> {
  const db = await supabaseServer();
  const { data, error } = await db.from("orders")
    .select("id, order_no, created_at, fulfilment, status, total_kobo, delivery_fee_kobo, payment_status, address_line, zone:delivery_zones(name), branch:branches(city, slug, phone), items:order_items(menu_item_id, name_snapshot, qty, unit_price_kobo, line_total_kobo)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error(`Orders failed to load: ${error.message}`);
  return (data ?? []) as unknown as MyOrder[];
}
