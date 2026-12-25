"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { emailLinkUrl, supabaseEmailLinks } from "@/lib/supabase/email-links";
import { homeFor, rolesFor, type AppRole } from "@/lib/auth/roles";
import { safeNext } from "@/lib/auth/next-path";

export type AuthState = { error?: string; field?: string; sent?: string; kind?: "exists" | "unconfirmed"; values?: Record<string, string> } | null;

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

type AuthProblem = { code?: string; message: string; status?: number } | null;

// Says what actually happened and what to do next. Supabase's own code is checked
// first, because its wording can change.
function friendly(problem: AuthProblem) {
  const code = problem?.code ?? "";
  const m = (problem?.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || m.includes("invalid login")) return "That email and password don't match. Check both, or reset your password.";
  if (code === "email_not_confirmed" || m.includes("email not confirmed")) return "You haven't confirmed your email yet. Open the link we sent you, then sign in.";
  const wait = m.match(/after (\d+) seconds?/);
  if (wait) return `We've just sent an email to this address. Check your inbox and spam, or try again in ${wait[1]} seconds.`;
  if (code === "over_email_send_rate_limit" || m.includes("email rate limit")) return "We've sent too many emails in the last hour, so we can't send another yet. Please try again in about an hour.";
  if (code === "over_request_rate_limit" || m.includes("rate limit") || m.includes("too many")) return "Too many tries in a short time. Wait a few minutes, then try again.";
  if (code === "email_address_invalid") return "We can't send email to that address. Check the spelling, or use another email.";
  if (code === "email_address_not_authorized") return "We can't send email to that address at the moment. Please call the restaurant and we'll help.";
  if (code === "weak_password" || m.includes("weak") || m.includes("pwned")) return "That password is too easy to guess. Choose a longer one, or mix in numbers and symbols.";
  if (code === "signup_disabled") return "New accounts are closed at the moment. You can still book and order without one.";
  // Not one we know: keep the code in the server log so it can be looked up.
  console.error("[auth] unexpected:", code || problem?.status || "no code", problem?.message);
  return "We couldn't finish that just now. Wait a minute and try again. If it keeps happening, call the restaurant and we'll help.";
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.message, field: String(issue.path[0]), values: keep(formData, ["email"]) };
  }

  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: friendly(error), kind: error?.code === "email_not_confirmed" ? "unconfirmed" : undefined, values: keep(formData, ["email"]) };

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
  // Every new account starts as a customer. The role comes only from a staff
  // invite, applied in the database after the email is confirmed.
  const { data, error } = await supabaseEmailLinks().auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name, phone: parsed.data.phone },
      emailRedirectTo: emailLinkUrl(next),
    },
  });
  // Supabase reports a used email either as an error, or as a user with no identities.
  const exists = error
    ? error.code === "user_already_exists" || error.code === "email_exists" || /already (been )?registered/i.test(error.message)
    : data.user?.identities?.length === 0;
  if (exists) {
    return { error: "This email already has an account.", kind: "exists", field: "email", values: keep(formData, ["name", "phone", "email"]) };
  }
  if (error) return { error: friendly(error), values: keep(formData, ["name", "phone", "email"]) };

  // Email confirmation switched off in Supabase: signed straight in.
  if (data.session) {
    await (await supabaseServer()).auth.setSession(data.session);
    redirect(next);
  }

  return { sent: parsed.data.email };
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/sign-in");
}

const resetSchema = z.object({ email });

/** Emails a reset link. Same reply whether or not the account exists. */
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = resetSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, field: "email", values: keep(formData, ["email"]) };
  const { error } = await supabaseEmailLinks().auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: emailLinkUrl("/reset-password"),
  });
  // Never say an email is on its way when it wasn't sent.
  if (error) return { error: friendly(error), values: keep(formData, ["email"]) };
  return { sent: parsed.data.email };
}

const newPasswordSchema = z.object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The two passwords don't match.", path: ["confirm"] });

/** Sets a new password for someone who arrived from the reset email. */
export async function setNewPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = newPasswordSchema.safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.message, field: String(issue.path[0]) };
  }
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "This reset link has expired. Ask for a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password" || /different from the old/i.test(error.message)) return { error: "Choose a password you haven't used before.", field: "password" };
    return { error: friendly(error) };
  }
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  redirect(homeFor((profile?.role ?? "customer") as AppRole));
}

const linkSchema = z.object({ accessToken: z.string().min(20).max(8000), refreshToken: z.string().min(6).max(500) });

/** Turns the sign-in details from an emailed link into a normal signed-in session. */
export async function finishEmailLink(input: { accessToken: string; refreshToken: string }): Promise<{ ok: boolean }> {
  const parsed = linkSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const supabase = await supabaseServer();
  // Supabase checks the token is genuine before the session is saved.
  const { error } = await supabase.auth.setSession({ access_token: parsed.data.accessToken, refresh_token: parsed.data.refreshToken });
  if (error) console.warn("[auth/link] failed:", error.code ?? error.name);
  return { ok: !error };
}
