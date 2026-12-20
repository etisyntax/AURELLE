import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

// Cookie-free client for public content (menu, branches, reviews).
// No visitor session is attached, so Next.js can cache these pages and
// rebuild them in the background instead of querying on every visit.
export function supabasePublic() {
  return createClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
