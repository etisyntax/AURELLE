"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { homeFor, rolesFor, type AppRole } from "@/lib/auth/roles";
import { safeNext } from "@/lib/auth/next-path";

export type AuthState = { error?: string; field?: string; sent?: string; values?: Record<string, string> } | null;

// Typed values go back with an error so the form can refill them (never the password).
const keep = (fd: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "").slice(0, 200)]));

const email = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200);
const password = z.string().min(8, "Use at least 8 characters.").max(72, "Keep it under 72 characters.");

const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password.").max(72) });

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  phone: z.string().trim().regex(/^\+?[0-9 ]{10,16}$/, "Enter a phone number like 0803 000 0000."),
  email,
  password,
});

function friendly(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "That email and password don't match.";
  if (m.includes("email not confirmed")) return "Confirm your email first. Check your inbox for our link.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Wait a minute and try again.";
  if (m.includes("weak") || m.includes("pwned")) return "Choose a stronger password.";
  return "Something went wrong. Please try again.";
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.message, field: String(issue.path[0]), values: keep(formData, ["email"]) };
  }

  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: friendly(error?.message ?? ""), values: keep(formData, ["email"]) };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  const role = (profile?.role ?? "customer") as AppRole;
  const next = safeNext(formData.get("next"));
  // Go back where they were heading if their role can open it, otherwise to their own area.
  const allowed = next ? rolesFor(next) : null;
  const canOpen = next && next !== "/" && (allowed === null || allowed.includes(role));
  redirect(canOpen ? next : homeFor(role));
}

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.message, field: String(issue.path[0]), values: keep(formData, ["name", "phone", "email"]) };
  }

  const next = safeNext(formData.get("next")) ?? "/account";
  const supabase = await supabaseServer();
  // Every new account starts as a customer. The role comes only from a staff
  // invite, applied in the database after the email is confirmed.
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name, phone: parsed.data.phone },
      emailRedirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: friendly(error.message), values: keep(formData, ["name", "phone", "email"]) };

  // Email confirmation switched off in Supabase: signed straight in.
  if (data.session) redirect(next);

  // Same reply whether or not the email already has an account, so the form
  // can't be used to find out who is registered.
  return { sent: parsed.data.email };
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/sign-in");
}
