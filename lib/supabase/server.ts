import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";

// Server client acting AS the signed-in visitor (or as a guest).
// Still uses the anon key, so RLS applies exactly as it would in the browser.
export async function supabaseServer() {
  const cookieStore = await cookies();
  return createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    // Each reset or confirmation email carries the id of the request that sent it
    // (sb_flow_id), so opening an older email can't use up or wipe the key that
    // a newer email needs. The callback hands that id back.
    auth: { experimental: { appendPkceFlowIdToRedirects: true } },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only. Middleware refreshes them instead.
        }
      },
    },
  });
}
