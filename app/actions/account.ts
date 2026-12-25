"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getProfile } from "@/lib/auth/guards";
import { supabaseServer } from "@/lib/supabase/server";

export type AccountResult = { ok: true } | { ok: false; error: string };

const uuid = z.string().uuid();

function failure(message: string | undefined): AccountResult {
  const m = (message ?? "").toLowerCase();
  if (m.includes("too_late_to_cancel")) return { ok: false, error: "It's less than 2 hours to your table, so please call the restaurant to cancel." };
  if (m.includes("order_already_accepted")) return { ok: false, error: "The kitchen has already started on this order. Please call the restaurant." };
  if (m.includes("booking_not_open")) return { ok: false, error: "This booking can no longer be changed." };
  if (m.includes("not_found")) return { ok: false, error: "We couldn't find that in your account." };
  return { ok: false, error: "That didn't go through. Please try again." };
}

export async function cancelMyBooking(id: string): Promise<AccountResult> {
  if (!(await getProfile())) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(id).success) return { ok: false, error: "Unknown booking." };
  const db = await supabaseServer();
  const { error } = await db.rpc("cancel_my_reservation", { p_id: id });
  if (error) return failure(error.message);
  revalidatePath("/account");
  return { ok: true };
}

export async function cancelMyOrder(id: string): Promise<AccountResult> {
  if (!(await getProfile())) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(id).success) return { ok: false, error: "Unknown order." };
  const db = await supabaseServer();
  const { error } = await db.rpc("cancel_my_order", { p_id: id });
  if (error) return failure(error.message);
  revalidatePath("/account");
  return { ok: true };
}

const detailsSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  phone: z.string().trim().regex(/^\+?[0-9 ]{10,16}$/, "Enter a phone number like 0803 000 0000."),
});

export async function updateMyDetails(input: { name: string; phone: string }): Promise<AccountResult> {
  const profile = await getProfile();
  if (!profile) return { ok: false, error: "Please sign in again." };
  const parsed = detailsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const db = await supabaseServer();
  const { error } = await db.from("profiles").update({ full_name: parsed.data.name, phone: parsed.data.phone }).eq("id", profile.id);
  if (error) return failure(error.message);
  revalidatePath("/account");
  return { ok: true };
}
