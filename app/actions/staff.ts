"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getProfile } from "@/lib/auth/guards";
import { supabaseServer } from "@/lib/supabase/server";

// Staff actions. Each one re-checks the role here, and the database checks it
// again (RLS plus the status-step triggers), so a forged request gets nowhere.

export type StaffResult = { ok: true } | { ok: false; error: string };

const ORDER_NEXT = {
  pending: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
  ready: "delivered",
} as const;

const RESERVATION_NEXT = { pending: "confirmed", confirmed: "completed" } as const;

const uuid = z.string().uuid();

async function staffOnly() {
  const profile = await getProfile();
  if (!profile || (profile.role !== "staff" && profile.role !== "admin")) return null;
  return profile;
}

function failure(message: string | undefined): StaffResult {
  const m = (message ?? "").toLowerCase();
  if (m.includes("invalid_order_transition") || m.includes("invalid_reservation_transition"))
    return { ok: false, error: "Someone else already moved this on. The screen has been refreshed." };
  if (m.includes("staff_can_only_claim")) return { ok: false, error: "This order is already with another team member." };
  return { ok: false, error: "That didn't save. Check your connection and try again." };
}

/** Moves an order one step on. `from` must match what the screen showed, so two taps can't skip a step. */
export async function advanceOrder(id: string, from: keyof typeof ORDER_NEXT): Promise<StaffResult> {
  const profile = await staffOnly();
  if (!profile) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(id).success || !(from in ORDER_NEXT)) return { ok: false, error: "Unknown order." };

  const db = await supabaseServer();
  const patch: Record<string, string> = { status: ORDER_NEXT[from] };
  const { data, error } = await db.from("orders")
    .update(patch).eq("id", id).eq("status", from).select("id, assigned_to").maybeSingle();
  if (error) return failure(error.message);
  if (!data) { revalidatePath("/staff/orders"); return failure("invalid_order_transition"); }

  // The first person to accept an order becomes its owner.
  if (from === "pending" && !data.assigned_to) {
    await db.from("orders").update({ assigned_to: profile.id }).eq("id", id).is("assigned_to", null);
  }
  revalidatePath("/staff/orders");
  return { ok: true };
}

const cancelSchema = z.object({ id: uuid, reason: z.string().trim().min(3, "Say why, in a few words.").max(200) });

export async function cancelOrder(id: string, reason: string): Promise<StaffResult> {
  const profile = await staffOnly();
  if (!profile) return { ok: false, error: "Please sign in again." };
  const parsed = cancelSchema.safeParse({ id, reason });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const db = await supabaseServer();
  const { data, error } = await db.from("orders")
    .update({ status: "cancelled", cancel_reason: parsed.data.reason })
    .eq("id", id).in("status", ["pending", "confirmed", "preparing", "ready"]).select("id").maybeSingle();
  if (error) return failure(error.message);
  revalidatePath("/staff/orders");
  return data ? { ok: true } : failure("invalid_order_transition");
}

export async function advanceBooking(id: string, from: keyof typeof RESERVATION_NEXT): Promise<StaffResult> {
  const profile = await staffOnly();
  if (!profile) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(id).success || !(from in RESERVATION_NEXT)) return { ok: false, error: "Unknown booking." };

  const db = await supabaseServer();
  const { data, error } = await db.from("reservations")
    .update({ status: RESERVATION_NEXT[from] }).eq("id", id).eq("status", from).select("id").maybeSingle();
  if (error) return failure(error.message);
  revalidatePath("/staff");
  return data ? { ok: true } : failure("invalid_reservation_transition");
}

export async function cancelBooking(id: string, note: string): Promise<StaffResult> {
  const profile = await staffOnly();
  if (!profile) return { ok: false, error: "Please sign in again." };
  const parsed = cancelSchema.safeParse({ id, reason: note });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const db = await supabaseServer();
  const stamp = `Cancelled by ${profile.full_name ?? profile.email}: ${parsed.data.reason}`;
  const { data: current } = await db.from("reservations").select("staff_notes").eq("id", id).maybeSingle();
  const notes = [current?.staff_notes, stamp].filter(Boolean).join("\n").slice(0, 1000);
  const { data, error } = await db.from("reservations")
    .update({ status: "cancelled", staff_notes: notes }).eq("id", id).in("status", ["pending", "confirmed"]).select("id").maybeSingle();
  if (error) return failure(error.message);
  revalidatePath("/staff");
  return data ? { ok: true } : failure("invalid_reservation_transition");
}

const noteSchema = z.object({ id: uuid, note: z.string().trim().max(1000) });

export async function saveBookingNote(id: string, note: string): Promise<StaffResult> {
  const profile = await staffOnly();
  if (!profile) return { ok: false, error: "Please sign in again." };
  const parsed = noteSchema.safeParse({ id, note });
  if (!parsed.success) return { ok: false, error: "Keep notes under 1,000 characters." };
  const db = await supabaseServer();
  const { data, error } = await db.from("reservations")
    .update({ staff_notes: parsed.data.note || null }).eq("id", id).select("id").maybeSingle();
  if (error || !data) return failure(error?.message);
  revalidatePath("/staff");
  return { ok: true };
}

const slug = z.string().regex(/^[a-z-]{2,40}$/);

/** Marks a dish sold out (or back on) at one kitchen for the rest of today. */
export async function setDishSoldOut(id: string, branch: string, soldOut: boolean): Promise<StaffResult> {
  const profile = await staffOnly();
  if (!profile) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(id).success || !slug.safeParse(branch).success || typeof soldOut !== "boolean") return { ok: false, error: "Unknown dish." };
  const db = await supabaseServer();
  const { error } = await db.rpc("set_sold_out", { p_item: id, p_branch: branch, p_sold_out: soldOut });
  if (error) {
    if (error.message.includes("other_kitchen")) return { ok: false, error: "You can only change your own kitchen's menu." };
    return failure(error.message);
  }
  revalidatePath("/staff/menu");
  return { ok: true };
}
