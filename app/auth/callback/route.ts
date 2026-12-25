import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth/next-path";

// Where the confirmation email link lands. Swaps the one-time code for a session
// cookie, then sends the person on. Handles both link styles Supabase can send.
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next")) ?? "/account";
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  const supabase = await supabaseServer();
  let ok = false;
  // A short reason code travels with a failed link, so "it didn't work" can be
  // told apart: expired, already used, opened in another browser, and so on.
  let reason = url.searchParams.get("error_code") ?? url.searchParams.get("error") ?? "";
  if (code) {
    // The library tags each email link with the id of the flow that sent it, so
    // the matching one-time key can be found when several are pending.
    const flowId = url.searchParams.get("sb_flow_id");
    const { error } = await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
    ok = !error;
    if (error) reason = error.code ?? error.name ?? "exchange_failed";
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    ok = !error;
    if (error) reason = error.code ?? error.name ?? "verify_failed";
  } else if (!reason) {
    reason = "no_code";
  }
  if (!ok) console.warn("[auth/callback] link failed:", reason);

  const dest = url.clone();
  dest.search = "";
  if (ok) {
    dest.pathname = next;
  } else {
    dest.pathname = "/sign-in";
    dest.searchParams.set("error", "link");
    if (reason) dest.searchParams.set("reason", reason.replace(/[^a-z0-9_]/gi, "").slice(0, 40));
  }
  return NextResponse.redirect(dest);
}
