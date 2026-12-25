import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth/guards";
import { supabaseServer } from "@/lib/supabase/server";

// Lets the cached booking and order pages fill in a signed-in guest's details.
// Never cached; returns nothing for visitors who aren't signed in.
export async function GET() {
  const profile = await getProfile();
  if (!profile) return new NextResponse(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
  const db = await supabaseServer();
  const { data } = await db.from("profiles").select("phone").eq("id", profile.id).maybeSingle();
  return NextResponse.json(
    { name: profile.full_name ?? "", email: profile.email, phone: data?.phone ?? "" },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
