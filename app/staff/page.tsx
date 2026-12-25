import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { clsx } from "clsx";
import { requireRole } from "@/lib/auth/guards";
import { getScope, getBookings, getBookingCounts, lagosToday } from "@/lib/data/staff";
import { BookingList } from "@/components/dash/BookingList";
import { KitchenSwitch } from "@/components/dash/StaffNav";
import { LiveRefresh } from "@/components/dash/LiveRefresh";

export const metadata: Metadata = { title: { absolute: "Bookings | AURÉLLE Team" } };

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function dayLabel(iso: string, i: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  return { top: i === 0 ? "Today" : i === 1 ? "Tomorrow" : DAYS[d.getUTCDay()], num: d.getUTCDate(), month: MONTHS[d.getUTCMonth()] };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ date?: string; branch?: string }> }) {
  const sp = await searchParams;
  const profile = await requireRole(["staff", "admin"], "/staff");
  const scope = await getScope(profile, sp.branch);

  const days = Array.from({ length: 7 }, (_, i) => lagosToday(i));
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : days[0];
  const branchId = scope.branch?.id ?? null;
  const [bookings, counts] = await Promise.all([
    getBookings(date, branchId),
    getBookingCounts(days[0], days[6], branchId),
  ]);

  const live = bookings.filter((b) => b.status === "pending" || b.status === "confirmed");
  const guests = live.reduce((n, b) => n + b.guests, 0);
  const toConfirm = live.filter((b) => b.status === "pending").length;
  const q = (d: string) => `/staff?date=${d}${sp.branch && scope.canSwitch ? `&branch=${sp.branch}` : ""}`;
  const d = new Date(`${date}T12:00:00Z`);

  return (
    <main className="mx-auto max-w-[1400px] px-5 pb-16 pt-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-gold">{scope.branch ? scope.branch.city.toUpperCase() : "ALL KITCHENS"}</p>
          <h1 className="mt-2 text-[40px] md:text-[48px]">Bookings</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <LiveRefresh tables={["reservations"]} />
          {scope.canSwitch && (
            <Suspense fallback={null}><KitchenSwitch branches={scope.branches} current={scope.branch?.slug ?? null} /></Suspense>
          )}
        </div>
      </div>

      <nav aria-label="Day" className="-mx-5 mt-8 flex snap-x gap-2 overflow-x-auto scroll-px-5 px-5 pb-1 md:mx-0 md:px-0">
        {days.map((iso, i) => {
          const l = dayLabel(iso, i);
          const c = counts[iso];
          const on = iso === date;
          return (
            <Link key={iso} href={q(iso)} aria-current={on ? "date" : undefined}
              className={clsx("press flex min-w-[88px] shrink-0 snap-start flex-col border px-3 py-2.5",
                on ? "border-ivory bg-ivory text-midnight" : "border-ivory/15 text-ivory/75 hover:border-ivory/40")}>
              <span className="text-[11px]">{l.top}</span>
              <span className="mt-0.5 flex items-baseline justify-between gap-2">
                <span className="font-display text-2xl leading-none">{l.num}</span>
                <span className={clsx("text-[11px] tabular-nums", on ? "text-midnight/70" : c?.pending ? "text-gold" : "text-ivory/45")}>
                  {c ? `${c.bookings}${c.pending ? ` · ${c.pending} new` : ""}` : "·"}
                </span>
              </span>
            </Link>
          );
        })}
      </nav>

      <p className="mb-2 mt-8 text-sm text-ivory/70">
        <span className="text-ivory">{DAYS[d.getUTCDay()]} {d.getUTCDate()} {MONTHS[d.getUTCMonth()]}</span>
        {" · "}{live.length} {live.length === 1 ? "booking" : "bookings"} · {guests} guests
        {toConfirm > 0 && <span className="text-gold"> · {toConfirm} to confirm</span>}
      </p>

      <BookingList bookings={bookings} showBranch={!scope.branch} />
    </main>
  );
}
