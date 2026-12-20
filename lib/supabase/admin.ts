import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { secret } from "@/lib/server/env";

// Secret key client (sb_secret_..., the replacement for the service role key). BYPASSES Row Level Security.
// Only for route handlers that must act as the restaurant itself:
// Paystack verification, webhooks, guest tracking lookups, and sending emails.
// Never pass its results to the browser without choosing the fields first.
export function supabaseAdmin() {
  return createClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, secret("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
