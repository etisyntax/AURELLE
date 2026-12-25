import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Picture } from "@/components/editorial/Picture";
import { BookingBar } from "@/components/home/BookingBar";
import { StatusStrip } from "@/components/home/OpenStatus";
import { HERO_PHOTO } from "@/lib/photos";
import type { Branch } from "@/lib/data/public";
import type { HoursRow } from "@/lib/hours";

export function Hero({ branches, hours }: { branches: Branch[]; hours: HoursRow[] }) {
  const lagos = branches[0];
  return (
    <>
      <div className="wrap flex min-h-10 items-center justify-center gap-4 border-b border-ivory/[0.08] text-[11px] text-taupe md:justify-between md:text-xs">
        <StatusStrip hours={hours} />
        {lagos && (
          <a href={whatsappLink(lagos)} target="_blank" rel="noopener noreferrer" className="lnk hidden pb-0.5 md:inline">
            Reserve on WhatsApp
          </a>
        )}
      </div>

      <section className="relative flex min-h-[680px] flex-col overflow-hidden md:min-h-[900px]">
        <Picture
          src={HERO_PHOTO} alt="The AURÉLLE dining room at night" label="Hero photograph: the dining room at night"
          labelPosition="top-right" labelClassName="pt-[120px] pr-7 md:pt-[150px] md:pr-[72px]" priority className="!absolute inset-0"
        />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(16,16,16,0.7)_0%,rgba(16,16,16,0)_26%,rgba(16,16,16,0)_52%,rgba(16,16,16,0.92)_100%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-2.5 border border-ivory/[0.14] md:inset-6" />

        <SiteHeader variant="hero" />

        <div className="wrap relative mt-auto flex items-end justify-between gap-10 pb-5 md:pb-9">
          <div className="rise">
            <h1 className="max-w-[860px] text-balance font-display text-[50px] font-light leading-none tracking-[-0.02em] md:text-[112px] md:leading-[0.94]">
              An <em>Artful</em> Expression of Dining.
            </h1>
            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
              <p className="text-ivory/80">Modern dining in Lagos, Abuja and Port Harcourt.</p>
              <Link href="/menu" className="lnk hit eyebrow pb-[5px]">View the menu</Link>
            </div>
          </div>
          <p className="mb-1.5 hidden whitespace-nowrap text-[11px] tracking-[0.14em] text-ivory/60 md:block">
            <span className="text-gold">ABOVE</span>&nbsp;&nbsp;The dining room, Victoria Island
          </p>
        </div>

        <BookingBar branches={branches} hours={hours} />
      </section>
    </>
  );
}

/** wa.me link with the branch number and a short opening line. */
export function whatsappLink(b: Branch) {
  const digits = b.phone.replace(/\D/g, "");
  const text = `Hello AURÉLLE ${b.city}, I would like to reserve a table.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
