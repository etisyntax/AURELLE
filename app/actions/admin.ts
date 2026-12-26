"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getProfile } from "@/lib/auth/guards";
import { supabaseServer } from "@/lib/supabase/server";

// Admin actions. Each checks the role here, and the database checks it again
// (admin-only functions and RLS), so nobody else can run them.

export type AdminResult = { ok: true; joined?: boolean } | { ok: false; error: string };

async function adminOnly() {
  const profile = await getProfile();
  return profile?.role === "admin" ? profile : null;
}

const uuid = z.string().uuid();
const role = z.enum(["staff", "admin"]);
const branch = z.union([z.literal(""), z.string().regex(/^[a-z-]{2,40}$/)]);

function failure(message: string | undefined): AdminResult {
  const m = (message ?? "").toLowerCase();
  if (m.includes("invalid_email")) return { ok: false, error: "Enter a valid email address." };
  if (m.includes("cannot_change_own_role")) return { ok: false, error: "You can't change your own access." };
  if (m.includes("branch_not_found")) return { ok: false, error: "Choose one of the three kitchens." };
  if (m.includes("member_not_found")) return { ok: false, error: "That person no longer has an account." };
  return { ok: false, error: "That didn't save. Check your connection and try again." };
}

const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  role,
  branch,
}).refine((v) => v.role === "admin" || v.branch !== "", { message: "Choose which kitchen they work in.", path: ["branch"] });

export async function inviteStaff(input: { email: string; role: string; branch: string }): Promise<AdminResult> {
  if (!(await adminOnly())) return { ok: false, error: "Please sign in again." };
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const db = await supabaseServer();
  const { data: inviteId, error } = await db.rpc("admin_invite_staff", { p_email: parsed.data.email, p_role: parsed.data.role, p_branch: parsed.data.branch || null });
  if (error) return failure(error.message);
  revalidatePath("/admin/team");
  // Someone who already has an account joins at once, with no link to send them.
  const { data: invite } = await db.from("staff_invites").select("accepted_at").eq("id", inviteId).maybeSingle();
  return { ok: true, joined: !!invite?.accepted_at };
}

export async function revokeInvite(id: string): Promise<AdminResult> {
  if (!(await adminOnly())) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(id).success) return { ok: false, error: "Unknown invite." };
  const db = await supabaseServer();
  const { error } = await db.rpc("admin_revoke_invite", { p_invite: id });
  if (error) return failure(error.message);
  revalidatePath("/admin/team");
  return { ok: true };
}

const memberSchema = z.object({ id: uuid, role: z.enum(["customer", "staff", "admin"]), branch });

/** Change a team member's role or kitchen. Role "customer" removes their access. */
export async function updateMember(input: { id: string; role: string; branch: string }): Promise<AdminResult> {
  if (!(await adminOnly())) return { ok: false, error: "Please sign in again." };
  const parsed = memberSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the role and kitchen." };
  const db = await supabaseServer();
  const { error } = await db.rpc("admin_update_member", { p_user: parsed.data.id, p_role: parsed.data.role, p_branch: parsed.data.branch || null });
  if (error) return failure(error.message);
  revalidatePath("/admin/team");
  return { ok: true };
}

const dishSchema = z.object({
  id: uuid,
  priceNaira: z.number().int("Use whole naira.").min(100, "Price looks too low.").max(5_000_000, "Price looks too high."),
  isSignature: z.boolean(),
  isAvailable: z.boolean(),
});

/** Saves a dish's price, signature mark and whether it's on the menu at all. */
export async function updateDish(input: { id: string; priceNaira: number; isSignature: boolean; isAvailable: boolean }): Promise<AdminResult> {
  if (!(await adminOnly())) return { ok: false, error: "Please sign in again." };
  const parsed = dishSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const db = await supabaseServer();
  const { data, error } = await db.from("menu_items")
    .update({ price_kobo: parsed.data.priceNaira * 100, is_signature: parsed.data.isSignature, is_available: parsed.data.isAvailable })
    .eq("id", parsed.data.id).select("id").maybeSingle();
  if (error || !data) return failure(error?.message);
  // Guests see the new price on their next page load instead of waiting for the cache.
  revalidatePath("/admin/menu");
  revalidatePath("/menu");
  revalidatePath("/order");
  revalidatePath("/");
  return { ok: true };
}

/** Marks a message as handled (or back to open), recording who did it. */
export async function setMessageHandled(id: string, handled: boolean): Promise<AdminResult> {
  const profile = await adminOnly();
  if (!profile) return { ok: false, error: "Please sign in again." };
  if (!uuid.safeParse(id).success || typeof handled !== "boolean") return { ok: false, error: "Unknown message." };
  const db = await supabaseServer();
  const { data, error } = await db.from("enquiries")
    .update({ is_read: handled, handled_by: handled ? profile.id : null }).eq("id", id).select("id").maybeSingle();
  if (error || !data) return failure(error?.message);
  revalidatePath("/admin/messages");
  return { ok: true };
}
