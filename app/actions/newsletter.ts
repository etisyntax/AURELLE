"use server";

import { z } from "zod";
import { supabasePublic } from "@/lib/supabase/public";

export type NewsletterState = { status: "idle" | "done" | "error"; message?: string };

const schema = z.string().trim().toLowerCase().email().max(254);

// Adds an email to the newsletter. A repeat signup is accepted quietly, so the
// form never reveals whether an address was already on the list.
export async function subscribe(_prev: NewsletterState, form: FormData): Promise<NewsletterState> {
  const parsed = schema.safeParse(form.get("email"));
  if (!parsed.success) return { status: "error", message: "Please enter a valid email address." };
  const { error } = await supabasePublic().rpc("subscribe_newsletter", { p_email: parsed.data });
  if (error) {
    console.error("[newsletter]", error.message);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
  return { status: "done" };
}
