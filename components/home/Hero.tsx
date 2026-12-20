import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Picture } from "@/components/editorial/Picture";
import { BookingBar } from "@/components/home/BookingBar";
import type { Branch } from "@/lib/data/public";

export function Hero({ branches }: { branches: Branch[] }) {
  return (
    <section className="relative flex min-h-[760px] flex-col overflow-hidden md:min-h-[960px]">
      <Picture
        src={null} alt="A signature AURÉLLE plate in low evening light" label="Hero photograph"
        labelPosition="top-right" labelClassName="pt-36 pr-10 md:pr-[72px]" priority className="!absolute inset-0"
      />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(16,16,16,0.78)_0%,rgba(16,16,16,0.05)_32%,rgba(16,16,16,0.25)_58%,rgba(16,16,16,0.96)_100%)]" />
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.09]">
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} stitchTiles="stitch" /></filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
      <div aria-hidden className="pointer-events-none absolute inset-2.5 border border-ivory/15 md:inset-6" />

      <SiteHeader variant="hero" />

      <div aria-hidden className="absolute left-[46px] top-1/2 hidden -translate-y-1/2 rotate-180 text-[10px] tracking-[0.5em] text-ivory/55 [writing-mode:vertical-rl] md:block">LAGOS · ABUJA · PORT HARCOURT</div>
      <div aria-hidden className="absolute right-[46px] top-1/2 hidden -translate-y-1/2 text-[10px] tracking-[0.5em] text-ivory/55 [writing-mode:vertical-rl] md:block">EST. MMXXVI</div>

      <div className="relative mt-auto px-6 pb-12 pt-20 text-center">
        <div aria-hidden className="mx-auto mb-[30px] h-14 w-px bg-gold" />
        <h1 className="rise mx-auto max-w-[1100px] text-balance font-display text-[52px] font-light leading-none tracking-[-0.02em] md:text-[128px] md:leading-[0.94]">
          An <em>Artful</em> Expression of Dining.
        </h1>
        <p className="rise mx-auto mt-[26px] max-w-[440px] text-ivory/80 [animation-delay:.2s]">
          Exceptional flavours, thoughtful craft and timeless hospitality.
        </p>
        <div className="rise mt-9 flex flex-wrap items-center justify-center gap-7 [animation-delay:.35s]">
          <Link href="/reservations" className="btn-gold min-h-14 px-[38px]">Reserve a Table</Link>
          <Link href="/menu" className="lnk eyebrow pb-1.5">Explore Our Menu</Link>
        </div>
      </div>

      <BookingBar branches={branches} />
    </section>
  );
}
