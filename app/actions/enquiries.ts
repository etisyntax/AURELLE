"use server";

import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";

export type EnquiryResult = { ok: true } | { ok: false; error: string; field?: string };

const TOPICS = ["general", "private-dining", "corporate", "celebration", "feedback", "press", "careers"] as const;

const schema = z.object({
  topic: z.enum(TOPICS, { message: "Please choose what your message is about." }),
  branch: z.union([z.literal(""), z.string().regex(/^[a-z-]{2,40}$/)]),
  experience: z.union([z.literal(""), z.string().regex(/^[a-z-]{2,60}$/)]),
  name: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(200),
  phone: z.union([z.literal(""), z.string().trim().regex(/^\+?[0-9 ]{10,16}$/, "Please enter a phone number like 0803 000 0000.")]),
  message: z.string().trim().min(5, "Please write a message of at least a few words.").max(4000, "Please keep your message under 4,000 characters."),
  date: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  guests: z.union([z.literal(""), z.coerce.number().int().min(1).max(500)]),
});

export async function submitEnquiry(input: Record<string, string>): Promise<EnquiryResult> {
  // Bots fill in every box, including this one that people never see.
  if (input.website) return { ok: true };

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.message, field: String(issue.path[0]) };
  }
  const v = parsed.data;
  const db = await supabaseServer();
  const { error } = await db.rpc("submit_enquiry", {
    p_topic: v.topic,
    p_branch: v.branch || null,
    p_experience: v.experience || null,
    p_name: v.name,
    p_email: v.email,
    p_phone: v.phone || null,
    p_message: v.message,
    p_date: v.date || null,
    p_guests: v.guests === "" ? null : v.guests,
  });
  if (error) return { ok: false, error: friendlyError(error.message) };
  return { ok: true };
}
