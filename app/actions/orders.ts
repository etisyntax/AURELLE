"use server";

import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

const orderInput = z.object({
  branch: z.string().regex(/^[a-z0-9-]{1,40}$/),
  fulfilment: z.enum(["delivery", "pickup"]),
  zoneId: z.string().uuid().nullable(),
  items: z.array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(50) })).min(1, "Your basket is empty.").max(30),
  name: z.string().trim().min(2, "Please enter your full name.").max(120),
  phone: z.string().trim().refine((v) => v.replace(/\D/g, "").length >= 10, "Please enter a valid phone number."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254),
  address: z.string().trim().max(300).optional(),
  addressNotes: z.string().trim().max(300, "Please keep directions under 300 characters.").optional(),
  notes: z.string().trim().max(500, "Please keep your note under 500 characters.").optional(),
  key: z.string().uuid(),
}).superRefine((v, ctx) => {
  if (v.fulfilment === "delivery" && !v.zoneId) ctx.addIssue({ code: "custom", path: ["zoneId"], message: "Please choose your area." });
  if (v.fulfilment === "delivery" && (v.address ?? "").length < 5) ctx.addIssue({ code: "custom", path: ["address"], message: "Please enter your delivery address." });
});

export type OrderResult =
  | { ok: true; orderNo: string; totalKobo: number; token: string | null }
  | { ok: false; field?: string; message: string; refreshMenu?: boolean };

/**
 * Places an order paid in person (cash or transfer on delivery or at pickup).
 * The database prices every line itself and checks the branch, area, hours
 * and availability, so nothing sent from the browser can change the total.
 * The same key from a double tap returns the same order.
 */
export async function placeOrder(input: z.infer<typeof orderInput>): Promise<OrderResult> {
  const parsed = orderInput.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, field: String(issue.path[0] ?? ""), message: issue.message };
  }
  const o = parsed.data;
  try {
    const db = await supabaseServer();
    const { data, error } = await db.rpc("create_order", {
      p_items: o.items.map((i) => ({ menu_item_id: i.id, qty: i.qty })),
      p_fulfilment: o.fulfilment,
      p_zone_id: o.fulfilment === "delivery" ? o.zoneId : null,
      p_name: o.name, p_email: o.email, p_phone: o.phone,
      p_address: o.fulfilment === "delivery" ? o.address ?? null : null,
      p_address_notes: o.addressNotes || null,
      p_payment_method: "cash",
      p_notes: o.notes || null,
      p_idempotency_key: o.key,
      p_branch: o.branch,
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error("no_row");
    return { ok: true, orderNo: row.order_no, totalKobo: row.total_kobo, token: row.track_token ?? null };
  } catch (e) {
    const raw = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
    console.error("[orders] create", raw);
    return { ok: false, message: friendlyError(raw), refreshMenu: raw.includes("item_unavailable") };
  }
}
