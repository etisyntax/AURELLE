import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { clsx } from "clsx";
import { requireRole } from "@/lib/auth/guards";
import { getOrderRecords, getReport, type RecordFilter, type RecordSort } from "@/lib/data/admin";
import { getScope, lagosToday } from "@/lib/data/staff";
import { formatNaira } from "@/lib/money";
import { KitchenSwitch } from "@/components/dash/StaffNav";
import { RecordsFilters, RecordsList, type GroupTotal } from "@/components/admin/OrderRecords";
import { StatementDownload } from "@/components/admin/StatementDownload";

export const metadata: Metadata = { title: { absolute: "Takings | AURÉLLE Admin" } };

const RANGES = [
  { id: "today", label: "Today", days: 1 },
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "12m", label: "12 months", days: 365 },
] as const;

const PAGE = 50;

type Search = { range?: string; branch?: string; view?: string; status?: string; sort?: string; show?: string };

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const profile = await requireRole(["admin"], "/admin");
  const scope = await getScope(profile, sp.branch);
  const range = RANGES.find((r) => r.id === sp.range) ?? RANGES[1];
  const view = sp.view === "month" ? "month" : sp.view === "day" ? "day" : range.days > 31 ? "month" : "day";
  const filter: RecordFilter = (["all", "taken", "open", "cancelled"] as const).find((f) => f === sp.status) ?? "all";
  const sort: RecordSort = (["newest", "oldest", "biggest"] as const).find((s) => s === sp.sort) ?? "newest";
  const show = Math.min(500, Math.max(PAGE, Number(sp.show) || PAGE));

  const to = lagosToday();
  const from = lagosToday(-(range.days - 1));
  const branchSlug = scope.branch?.slug ?? null;

  // This period, the same length of time just before it (for "up 12%"), and the order records.
  const [r, prev, { records, total }] = await Promise.all([
    getReport(from, to, branchSlug),
    getReport(lagosToday(-(2 * range.days - 1)), lagosToday(-range.days), branchSlug),
    getOrderRecords({ from, to, branchId: scope.branch?.id ?? null, filter, sort, limit: show }),
  ]);

  const avg = r.orders_taken ? Math.round(r.revenue_kobo / r.orders_taken) : 0;
  const prevAvg = prev.orders_taken ? Math.round(prev.revenue_kobo / prev.orders_taken) : 0;
  const against = range.days === 1 ? "yesterday" : range.days === 365 ? "the year before" : `last ${range.days} days`;
  const change = (now: number, before: number) => {
    if (!before) return now ? `New since ${against}` : `Same as ${against}`;
    const pct = Math.round(((now - before) / before) * 100);
    return pct === 0 ? `Same as ${against}` : `${pct > 0 ? "Up" : "Down"} ${Math.abs(pct)}% vs ${against}`;
  };

  // Totals for each day or month heading, from the report so they cover every
  // order in that day or month, not just the ones loaded on the page.
  const totals: Record<string, GroupTotal> = {};
  for (const d of r.by_day) {
    const key = view === "day" ? d.day : d.day.slice(0, 7);
    const t = (totals[key] ??= { revenue_kobo: 0, orders: 0 });
    t.revenue_kobo += d.revenue_kobo;
    t.orders += d.orders;
  }

  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({ range: range.id, ...(scope.branch ? { branch: scope.branch.slug } : {}), view, status: filter, sort, ...extra }));
    return `/admin?${p.toString()}`;
  };
  const rangeHref = (id: string) => `/admin?range=${id}${scope.branch ? `&branch=${scope.branch.slug}` : ""}`;

  return (
    <main className="mx-auto max-w-[1400px] px-5 pb-16 pt-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-gold">{scope.branch ? scope.branch.city.toUpperCase() : "ALL KITCHENS"}</p>
          <h1 className="mt-2 text-[40px] md:text-[48px]">Takings</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Period" className="flex border border-ivory/15 text-xs">
            {RANGES.map((x) => (
              <Link key={x.id} href={rangeHref(x.id)} aria-current={x.id === range.id ? "true" : undefined}
                className={clsx("press px-3 py-2", x.id === range.id ? "bg-ivory text-midnight" : "text-ivory/65 hover:text-ivory")}>{x.label}</Link>
            ))}
          </div>
          <Suspense fallback={null}><KitchenSwitch branches={scope.branches} current={scope.branch?.slug ?? null} /></Suspense>
        </div>
      </div>

      {/* Headline numbers */}
      <dl className="mt-10 grid grid-cols-2 border-y border-ivory/10 lg:grid-cols-4">
        {[
          { k: "Taken", v: formatNaira(r.revenue_kobo), vs: change(r.revenue_kobo, prev.revenue_kobo), note: "Paid, delivered or collected" },
          { k: "Orders", v: String(r.orders_taken), vs: change(r.orders_taken, prev.orders_taken), note: `${r.orders_open} still open · ${r.orders_cancelled} cancelled` },
          { k: "Average order", v: avg ? formatNaira(avg) : "·", vs: change(avg, prevAvg), note: `${r.delivery_share}% delivery` },
          { k: "Guests booked", v: String(r.covers), vs: change(r.covers, prev.covers), note: `${r.bookings} bookings · ${r.bookings_cancelled} cancelled` },
        ].map((x, i) => (
          <div key={x.k} className={clsx("py-6 pr-4", i % 2 === 1 && "border-l border-ivory/10 pl-4 lg:pl-6", i >= 2 && "border-t border-ivory/10 lg:border-t-0", i === 2 && "lg:border-l lg:pl-6")}>
            <dt className="text-xs text-ivory/60">{x.k}</dt>
            <dd className="mt-2 font-display text-[34px] leading-none tabular-nums md:text-[44px]">{x.v}</dd>
            <dd className="mt-3 text-xs text-ivory/80">{x.vs}</dd>
            <dd className="mt-1 text-xs text-ivory/45">{x.note}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        {!scope.branch ? (
          <table className="w-full self-start text-sm">
            <caption className="mb-3 text-left font-sans text-sm text-ivory">By kitchen</caption>
            <thead className="text-left text-xs text-ivory/50">
              <tr className="border-b border-ivory/10"><th className="py-2 font-normal">Kitchen</th><th className="py-2 text-right font-normal">Taken</th><th className="py-2 text-right font-normal">Orders</th><th className="py-2 text-right font-normal">Guests</th></tr>
            </thead>
            <tbody>
              {r.by_branch.map((b) => (
                <tr key={b.slug} className="border-b border-ivory/[0.06]">
                  <td className="py-3"><Link href={`/admin?range=${range.id}&branch=${b.slug}`} className="lnk">{b.city}</Link></td>
                  <td className="py-3 text-right tabular-nums">{formatNaira(b.revenue_kobo)}</td>
                  <td className="py-3 text-right tabular-nums text-ivory/75">{b.orders}</td>
                  <td className="py-3 text-right tabular-nums text-ivory/75">{b.covers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <div className="hidden lg:block" />}

        <section aria-labelledby="top">
          <h2 id="top" className="font-sans text-sm text-ivory">Best sellers</h2>
          {r.top_dishes.length === 0 ? (
            <p className="mt-4 text-sm text-ivory/45">Nothing sold in this period yet.</p>
          ) : (
            <ol className="mt-3">
              {r.top_dishes.map((d, i) => (
                <li key={d.name} className="flex items-baseline gap-4 border-b border-ivory/[0.06] py-3 text-sm">
                  <span className="w-5 tabular-nums text-gold">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{d.name}</span>
                  <span className="tabular-nums text-ivory/60">{d.qty} sold</span>
                  <span className="w-24 text-right tabular-nums">{formatNaira(d.revenue_kobo)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {/* Every order, listed like a bank statement */}
      <section aria-labelledby="records" className="mt-14">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-4">
          <h2 id="records" className="font-sans text-sm text-ivory">Orders</h2>
          <Suspense fallback={null}><RecordsFilters view={view} filter={filter} sort={sort} /></Suspense>
        </div>
        <div className="mb-4"><StatementDownload today={to} branch={scope.branch?.slug ?? null} branchCity={scope.branch?.city ?? null} /></div>
        <RecordsList records={records} view={view} totals={totals} shown={records.length} total={total}
          moreHref={records.length < total ? qs({ show: String(show + PAGE) }) : null} />
      </section>
    </main>
  );
}
