import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

// Used only to send emails that contain a sign-in link (password reset, confirm
// your email). The normal server client ties a link to the browser that asked for
// it, so a link requested on a laptop fails when the email is opened on a phone.
// "implicit" links work in any browser. They still expire and work once.
export function supabaseEmailLinks() {
  return createClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** Where every emailed link lands. */
export const emailLinkUrl = (next: string) => `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/link?next=${encodeURIComponent(next)}`;
