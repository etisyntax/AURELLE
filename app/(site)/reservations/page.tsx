import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ReservationFlow } from "@/components/reserve/ReservationFlow";
import { getBookableExperiences, getBookingSettings, getBranches, getOpeningHours } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "Reserve a Table",
  description: "Book a table at AURÉLLE in Lagos, Abuja or Port Harcourt. See free times and request your booking in a minute.",
};

// Free times are fetched live in the browser; the page shell can be cached.
export const revalidate = 300;

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ReservationsPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const [branches, hours, settings, experiences] = await Promise.all([
    getBranches(), getOpeningHours(), getBookingSettings(), getBookableExperiences(),
  ]);
  return (
    <>
      <SiteHeader active="Reserve" />
      <section className="wrap pb-12 pt-14 md:pb-16 md:pt-20">
        <p className="eyebrow tracking-[0.3em] text-gold">Reservations</p>
        <h1 className="mt-4 font-display text-[52px] font-light leading-[0.95] md:text-[96px]">Book a <em>table</em>.</h1>
      </section>
      <main className="wrap pb-32 md:pb-40">
        <ReservationFlow
          branches={branches} hours={hours} settings={settings} experiences={experiences}
          initial={{ branch: one(sp.branch), date: one(sp.date), time: one(sp.time), guests: one(sp.guests), experience: one(sp.experience) }}
        />
      </main>
    </>
  );
}
