import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Picture } from "@/components/editorial/Picture";
import { BookingBar } from "@/components/home/BookingBar";
import { StatusStrip } from "@/components/home/OpenStatus";
import { Film } from "@/components/home/Film";
import { FILM_PHOTOS, HERO_PHOTO } from "@/lib/photos";
import type { Branch, MenuItem } from "@/lib/data/public";
import type { HoursRow } from "@/lib/hours";

export function Hero({ branches, hours, dishes }: { branches: Branch[]; hours: HoursRow[]; dishes: MenuItem[] }) {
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

      <Film
        photos={FILM_PHOTOS} dishes={dishes}
        header={<SiteHeader variant="hero" />}
        poster={<Picture src={HERO_PHOTO} alt="The AURÉLLE dining room at night" label="Hero photograph: the dining room at night" priority className="!absolute inset-0" />}
        opening={
          <>
            <div className="wrap flex items-end justify-between gap-10 pb-5 md:pb-9">
              <div className="rise">
                <h1 className="max-w-[860px] text-balance font-display text-[50px] font-light leading-none tracking-[-0.02em] md:text-[clamp(64px,min(8vw,13vh),112px)] md:leading-[0.94]">
                  An <em>Artful</em> Expression of Dining.
                </h1>
                <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
                  <p className="text-ivory/80">Modern dining in Lagos, Abuja and Port Harcourt.</p>
                  <Link href="/menu" className="lnk hit eyebrow pb-[5px]">View the menu</Link>
                </div>
              </div>
            </div>
            <BookingBar branches={branches} hours={hours} />
          </>
        }
      />
    </>
  );
}

/** wa.me link with the branch number and a short opening line. */
export function whatsappLink(b: Branch) {
  const digits = b.phone.replace(/\D/g, "");
  const text = `Hello AURÉLLE ${b.city}, I would like to reserve a table.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
