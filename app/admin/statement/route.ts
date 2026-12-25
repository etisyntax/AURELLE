import { NextResponse, type NextRequest } from "next/server";
import { getProfile } from "@/lib/auth/guards";
import { getOrderRecords, statementRange } from "@/lib/data/admin";
import { supabaseServer } from "@/lib/supabase/server";

// Downloads every order in a period as a spreadsheet file (CSV opens in Excel,
// Google Sheets and Numbers). Admin only: checked here, and RLS checks again.
const STATUS: Record<string, string> = {
  pending: "New", confirmed: "Accepted", preparing: "Cooking", ready: "Ready", delivered: "Completed", cancelled: "Cancelled",
};

// Quote every cell, and defuse anything a spreadsheet would treat as a formula.
const cell = (v: string | number) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(request: NextRequest) {
  const profile = await getProfile();
  if (profile?.role !== "admin") return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const sp = request.nextUrl.searchParams;
  const range = statementRange(sp.get("from"), sp.get("to"));
  if (!range) return NextResponse.json({ error: "Choose a period of up to a year." }, { status: 400 });

  let branchId: string | null = null;
  let branchName = "all-kitchens";
  const slug = sp.get("branch");
  if (slug) {
    const db = await supabaseServer();
    const { data } = await db.from("branches").select("id, slug").eq("slug", slug).maybeSingle();
    if (!data) return NextResponse.json({ error: "Unknown kitchen." }, { status: 400 });
    branchId = data.id;
    branchName = data.slug;
  }

  const { records } = await getOrderRecords({ ...range, branchId, filter: "all", sort: "oldest", limit: 10000 });

  const head = ["Date", "Time", "Order", "Guest", "Phone", "Kitchen", "Type", "Area", "Items", "Payment", "Status", "Delivery fee (NGN)", "Total (NGN)", "Cancel reason"];
  const lines = records.map((r) => {
    const d = new Date(new Date(r.created_at).getTime() + 3600e3); // Lagos time
    return [
      d.toISOString().slice(0, 10),
      d.toISOString().slice(11, 16),
      r.order_no, r.customer_name, r.phone, r.branch?.city ?? "",
      r.fulfilment === "pickup" ? "Pickup" : "Delivery", r.zone?.name ?? "",
      r.items.map((i) => `${i.qty}x ${i.name_snapshot}`).join("; "),
      r.payment_status === "paid" ? "Paid online" : r.fulfilment === "pickup" ? "Pay at pickup" : "Pay on delivery",
      STATUS[r.status] ?? r.status,
      (r.delivery_fee_kobo / 100).toFixed(0),
      (r.total_kobo / 100).toFixed(0),
      r.cancel_reason ?? "",
    ].map(cell).join(",");
  });

  // The byte-order mark makes Excel read names with accents correctly.
  const body = "\uFEFF" + [head.map(cell).join(","), ...lines].join("\r\n");
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aurelle-statement-${branchName}-${range.from}-to-${range.to}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
