import { NextResponse, type NextRequest } from "next/server";
import { supabasePublic } from "@/lib/supabase/public";
import { lagosNow } from "@/lib/hours";

// Dishes a kitchen has sold out today, for the order page. Public, tiny, and
// cached at the edge for 15 seconds so a busy evening doesn't hit the database
// once per guest. The database still refuses a sold-out dish at checkout.
export async function GET(request: NextRequest) {
  const branch = request.nextUrl.searchParams.get("branch") ?? "";
  if (!/^[a-z-]{2,40}$/.test(branch)) return NextResponse.json({ ids: [] }, { status: 400 });

  const today = lagosNow().toISOString().slice(0, 10);
  const { data, error } = await supabasePublic()
    .from("menu_item_sold_out")
    .select("menu_item_id, branches!inner(slug)")
    .eq("branches.slug", branch)
    .eq("sold_out_on", today);
  if (error) return NextResponse.json({ ids: [] }, { status: 502 });

  return NextResponse.json(
    { ids: (data ?? []).map((r) => r.menu_item_id) },
    { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } },
  );
}
