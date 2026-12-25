import "server-only";
import { supabaseServer } from "@/lib/supabase/server";

// Reads for the admin screens. Each runs as the signed-in admin; the database
// functions refuse anyone else (admin_only), so a leaked URL shows nothing.

export type Report = {
  revenue_kobo: number; orders_taken: number; orders_open: number; orders_cancelled: number;
  delivery_share: number; bookings: number; covers: number; bookings_cancelled: number;
  by_day: { day: string; revenue_kobo: number; orders: number; covers: number }[];
  by_branch: { city: string; slug: string; revenue_kobo: number; orders: number; covers: number }[];
  top_dishes: { name: string; qty: number; revenue_kobo: number }[];
};

export async function getReport(from: string, to: string, branch: string | null): Promise<Report> {
  const db = await supabaseServer();
  const { data, error } = await db.rpc("admin_report", { p_from: from, p_to: to, p_branch: branch });
  if (error) throw new Error(`Report failed to load: ${error.message}`);
  return data as Report;
}

export type Member = { id: string; email: string; full_name: string | null; role: "staff" | "admin"; branch: { slug: string; city: string } | null };
export type Invite = { id: string; email: string; role: "staff" | "admin"; expires_at: string; created_at: string; branch: { slug: string; city: string } | null };

export async function getTeam() {
  const db = await supabaseServer();
  const [members, invites] = await Promise.all([
    db.from("profiles").select("id, email, full_name, role, branch:branches(slug, city)").in("role", ["staff", "admin"]).order("role").order("full_name"),
    db.from("staff_invites").select("id, email, role, expires_at, created_at, branch:branches(slug, city)")
      .is("accepted_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }),
  ]);
  if (members.error) throw new Error(`Team failed to load: ${members.error.message}`);
  return { members: (members.data ?? []) as unknown as Member[], invites: (invites.data ?? []) as unknown as Invite[] };
}

export type AdminDish = {
  id: string; name: string; description: string; price_kobo: number;
  is_available: boolean; is_signature: boolean; category_id: string;
};

export async function getAdminMenu() {
  const db = await supabaseServer();
  const [cats, items] = await Promise.all([
    db.from("menu_categories").select("id, name").order("sort_order"),
    db.from("menu_items").select("id, name, description, price_kobo, is_available, is_signature, category_id").order("sort_order"),
  ]);
  if (items.error) throw new Error(`Menu failed to load: ${items.error.message}`);
  return { categories: (cats.data ?? []) as { id: string; name: string }[], items: (items.data ?? []) as AdminDish[] };
}

export type OrderRecord = {
  id: string; order_no: string; customer_name: string; phone: string;
  fulfilment: "delivery" | "pickup"; total_kobo: number; delivery_fee_kobo: number;
  status: "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled";
  payment_status: string; payment_method: string; cancel_reason: string | null; created_at: string;
  zone: { name: string } | null; branch: { city: string } | null;
  items: { name_snapshot: string; qty: number; line_total_kobo: number }[];
};

export type RecordFilter = "all" | "taken" | "open" | "cancelled";
export type RecordSort = "newest" | "oldest" | "biggest";

/** Orders as a list of records for the takings page, newest first by default. */
export async function getOrderRecords(opts: {
  from: string; to: string; branchId: string | null; filter: RecordFilter; sort: RecordSort; limit: number;
}) {
  const db = await supabaseServer();
  // Lagos midnight to midnight, as UTC times.
  const start = new Date(`${opts.from}T00:00:00+01:00`).toISOString();
  const end = new Date(new Date(`${opts.to}T00:00:00+01:00`).getTime() + 864e5).toISOString();
  let q = db.from("orders")
    .select("id, order_no, customer_name, phone, fulfilment, total_kobo, delivery_fee_kobo, status, payment_status, payment_method, cancel_reason, created_at, zone:delivery_zones(name), branch:branches(city), items:order_items(name_snapshot, qty, line_total_kobo)", { count: "exact" })
    .gte("created_at", start).lt("created_at", end);
  if (opts.branchId) q = q.eq("branch_id", opts.branchId);
  if (opts.filter === "taken") q = q.neq("status", "cancelled").or("status.eq.delivered,payment_status.eq.paid");
  if (opts.filter === "open") q = q.in("status", ["pending", "confirmed", "preparing", "ready"]);
  if (opts.filter === "cancelled") q = q.eq("status", "cancelled");
  q = opts.sort === "biggest"
    ? q.order("total_kobo", { ascending: false }).order("created_at", { ascending: false })
    : q.order("created_at", { ascending: opts.sort === "oldest" });
  const { data, count, error } = await q.limit(opts.limit);
  if (error) throw new Error(`Orders failed to load: ${error.message}`);
  return { records: (data ?? []) as unknown as OrderRecord[], total: count ?? 0 };
}

/** Checks a statement period from the URL: real dates, in order, at most about a year. */
export function statementRange(from: string | null, to: string | null) {
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!from || !to || !iso.test(from) || !iso.test(to)) return null;
  const a = new Date(`${from}T00:00:00Z`).getTime(), b = new Date(`${to}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b < a || (b - a) / 864e5 > 370) return null;
  return { from, to };
}

export type Message = {
  id: string; topic: string; subject: string; name: string; email: string; phone: string | null;
  message: string; preferred_date: string | null; guests: number | null; is_read: boolean; created_at: string;
  branch: { city: string } | null; handler: { full_name: string | null } | null;
};

export async function getMessages(show: "open" | "all") {
  const db = await supabaseServer();
  let q = db.from("enquiries")
    .select("id, topic, subject, name, email, phone, message, preferred_date, guests, is_read, created_at, branch:branches(city), handler:profiles!enquiries_handled_by_fkey(full_name)")
    .order("created_at", { ascending: false }).limit(200);
  if (show === "open") q = q.eq("is_read", false);
  const { data, error } = await q;
  if (error) throw new Error(`Messages failed to load: ${error.message}`);
  return (data ?? []) as unknown as Message[];
}

export async function countOpenMessages() {
  const db = await supabaseServer();
  const { count } = await db.from("enquiries").select("id", { count: "exact", head: true }).eq("is_read", false);
  return count ?? 0;
}
