import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { type AppRole, homeFor } from "@/lib/auth/roles";

export type SessionProfile = {
  id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  branch_id: string | null;
};

// Returns the signed-in profile or null. getUser() checks the token with Supabase,
// unlike getSession(), which only reads the cookie.
// cache(): the layout and the page share one lookup per request instead of two.
export const getProfile = cache(async (): Promise<SessionProfile | null> => {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("id, email, full_name, role, branch_id").eq("id", user.id).single();
  return (data as SessionProfile) ?? null;
});

// Second gate inside each protected layout, behind middleware.
export async function requireRole(allowed: AppRole[], nextPath: string) {
  const profile = await getProfile();
  if (!profile) redirect(`/sign-in?next=${encodeURIComponent(nextPath)}`);
  if (!allowed.includes(profile.role)) redirect(homeFor(profile.role));
  return profile;
}
