import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth/guards";
import { getOrderRecords, statementRange } from "@/lib/data/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/money";
import { PrintButton } from "@/components/admin/PrintButton";

export const metadata: Metadata = { title: { absolute: "Statement | AURÉLLE Admin" } };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const STATUS: Record<string, string> = { pending: "New", confirmed: "Accepted", preparing: "Cooking", ready: "Ready", delivered: "Completed", cancelled: "Cancelled" };
const nice = (iso: string) => { const d = new Date(`${iso}T12:00:00Z`); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

// A printable statement: the browser's "Save as PDF" turns this into the PDF.
// Light paper colours here, whatever the site's dark theme.
export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; branch?: string }> }) {
  const sp = await searchParams;
  await requireRole(["admin"], "/admin");
  const range = statementRange(sp.from ?? null, sp.to ?? null);
  if (!range) {
    return <main className="mx-auto max-w-xl px-6 py-24 text-center"><p>Choose a period of up to a year.</p><Link href="/admin" className="lnk mt-4 inline-block">Back to takings</Link></main>;
  }

  let branch: { id: string; city: string } | null = null;
  if (sp.branch) {
    const db = await supabaseServer();
    const { data } = await db.from("branches").select("id, city").eq("slug", sp.branch).maybeSingle();
    branch = data;
  }
  const { records } = await getOrderRecords({ ...range, branchId: branch?.id ?? null, filter: "all", sort: "oldest", limit: 10000 });

  const taken = records.filter((r) => r.status !== "cancelled" && (r.status === "delivered" || r.payment_status === "paid"));
  const total = taken.reduce((n, r) => n + r.total_kobo, 0);
  const fees = taken.reduce((n, r) => n + r.delivery_fee_kobo, 0);
  const cancelled = records.filter((r) => r.status === "cancelled").length;
  const open = records.length - taken.length - cancelled;
  const now = new Date(Date.now() + 3600e3);

  return (
    <main className="mx-auto max-w-[900px] px-5 py-8 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/admin" className="lnk text-sm text-ivory/70">Back to takings</Link>
        <PrintButton />
      </div>

      <article className="bg-ivory p-8 text-midnight md:p-12 print:p-0 [print-color-adjust:exact]">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-midnight/15 pb-6">
          <div>
            <p className="font-display text-[28px] tracking-[0.3em]">AURÉLLE</p>
            <p className="mt-1 text-xs text-midnight/60">Lagos · Abuja · Port Harcourt</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-display text-2xl">Statement of orders</p>
            <p className="mt-1 text-midnight/70">{nice(range.from)} to {nice(range.to)}</p>
            <p className="text-midnight/70">{branch ? `${branch.city} kitchen` : "All kitchens"}</p>
          </div>
        </header>

        <dl className="grid grid-cols-2 gap-4 border-b border-midnight/15 py-6 text-sm md:grid-cols-4">
          <div><dt className="text-xs text-midnight/60">Taken</dt><dd className="mt-1 text-lg tabular-nums">{formatNaira(total)}</dd></div>
          <div><dt className="text-xs text-midnight/60">Completed orders</dt><dd className="mt-1 text-lg tabular-nums">{taken.length}</dd></div>
          <div><dt className="text-xs text-midnight/60">Delivery fees in total</dt><dd className="mt-1 text-lg tabular-nums">{formatNaira(fees)}</dd></div>
          <div><dt className="text-xs text-midnight/60">Open · cancelled</dt><dd className="mt-1 text-lg tabular-nums">{open} · {cancelled}</dd></div>
        </dl>

        {records.length === 0 ? (
          <p className="py-10 text-center text-sm text-midnight/60">No orders in this period.</p>
        ) : (
          <table className="mt-4 w-full text-[12px]">
            <thead className="text-left text-midnight/60">
              <tr className="border-b border-midnight/15">
                <th className="py-2 font-normal">Date</th><th className="py-2 font-normal">Order</th><th className="py-2 font-normal">Guest</th>
                <th className="py-2 font-normal">Type</th><th className="py-2 font-normal">Status</th><th className="py-2 text-right font-normal">Amount</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => {
                const d = new Date(new Date(r.created_at).getTime() + 3600e3);
                return (
                  <tr key={r.id} className="break-inside-avoid border-b border-midnight/[0.08] align-top">
                    <td className="py-2 pr-2 tabular-nums">{d.getUTCDate()} {MONTHS[d.getUTCMonth()]}, {d.toISOString().slice(11, 16)}</td>
                    <td className="py-2 pr-2 tabular-nums">{r.order_no}</td>
                    <td className="py-2 pr-2">{r.customer_name}{!branch && r.branch ? <span className="block text-midnight/55">{r.branch.city}</span> : null}</td>
                    <td className="py-2 pr-2">{r.fulfilment === "pickup" ? "Pickup" : `Delivery${r.zone ? `, ${r.zone.name}` : ""}`}</td>
                    <td className="py-2 pr-2">{STATUS[r.status]}</td>
                    <td className={`py-2 text-right tabular-nums ${r.status === "cancelled" ? "text-midnight/45 line-through" : ""}`}>{formatNaira(r.total_kobo)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <footer className="mt-8 text-[11px] text-midnight/55">
          Generated {now.getUTCDate()} {MONTHS[now.getUTCMonth()]} {now.getUTCFullYear()}, {now.toISOString().slice(11, 16)} (Lagos time). Taken counts orders paid online, delivered or collected. Times are Lagos time.
        </footer>
      </article>
    </main>
  );
}
