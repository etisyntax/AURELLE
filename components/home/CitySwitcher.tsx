"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Picture } from "@/components/editorial/Picture";
import { Reveal } from "@/components/home/Reveal";
import { BranchStatus } from "@/components/home/OpenStatus";
import type { HoursRow } from "@/lib/hours";

type City = { slug: string; city: string; mood?: string; address: string; photo?: string; whatsapp: string; directions: string };

// One branch fills the width; the row of names changes which. Every city's details share
// the same grid cell, so a longer address never moves the links.
export function CitySwitcher({ cities, hours }: { cities: City[]; hours: HoursRow[] }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const touch = useRef<[number, number] | null>(null);
  const n = cities.length;
  const go = (i: number, focus = false) => { const k = (i + n) % n; setActive(k); if (focus) tabs.current[k]?.focus(); };

  return (
    <div className="relative min-h-[max(100vh,600px)]">
      <div className="wrap pointer-events-none absolute inset-x-0 top-[104px] z-20 md:top-[108px] lg:flex lg:items-end lg:justify-between">
        <Reveal><h2 className="text-balance font-display text-[38px] font-light leading-none md:text-[clamp(44px,4vw,60px)]">Three rooms, <em>one</em> kitchen.</h2></Reveal>
        <Reveal delay={0.08} className="mt-5 lg:mt-0"><div role="tablist" aria-label="Choose a city" className="pointer-events-auto flex gap-7 md:gap-11">
          {cities.map((c, i) => (
            <button
              key={c.slug} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`city-tab-${c.slug}`}
              aria-selected={i === active} aria-controls={`city-${c.slug}`} tabIndex={i === active ? 0 : -1} onClick={() => go(i)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") { e.preventDefault(); go(active + 1, true); }
                if (e.key === "ArrowLeft") { e.preventDefault(); go(active - 1, true); }
              }}
              className={`relative min-h-12 whitespace-nowrap pb-3 font-display text-[23px] transition-colors duration-200 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:bg-gold after:transition-transform after:duration-300 md:text-[30px] ${i === active ? "text-ivory after:scale-x-100" : "text-ivory/65 after:scale-x-0 hover:text-ivory"}`}
            >
              {c.city}
            </button>
          ))}
        </div></Reveal>
      </div>

      <div
        className="absolute inset-0 grid overflow-hidden bg-[#1b1511]"
        onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const dx = e.changedTouches[0].clientX - touch.current[0], dy = e.changedTouches[0].clientY - touch.current[1];
          touch.current = null;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) go(active + (dx < 0 ? 1 : -1));
        }}
      >
        {cities.map((c, i) => {
          const on = i === active;
          return (
            <div
              key={c.slug} role="tabpanel" id={`city-${c.slug}`} aria-labelledby={`city-tab-${c.slug}`} inert={!on}
              className={`relative col-start-1 row-start-1 flex items-end transition-opacity duration-700 ease-out ${on ? "z-10 opacity-100" : "opacity-0"}`}
            >
              <Reveal still className="absolute inset-0"><div className={`absolute inset-0 transition-transform duration-[1400ms] ease-out motion-reduce:transform-none ${on ? "scale-100" : "scale-[1.06]"}`}>
                <Picture src={c.photo} alt={`The AURÉLLE ${c.city} dining room`} label="Room photo" labelPosition="top-left" className="!absolute inset-0 bg-[#1b1511]" sizes="100vw" />
              </div></Reveal>
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(16,16,16,.84)_0%,rgba(16,16,16,.58)_24%,rgba(16,16,16,.06)_46%,rgba(16,16,16,.5)_70%,rgba(16,16,16,.92)_100%)]" />
              <div className="wrap relative w-full pb-[calc(100lvh-100svh+108px)] md:flex md:items-end md:justify-between md:gap-10 md:pb-11">
                <Reveal>
                  {c.mood && <p className="text-sm text-ivory/80">{c.mood}</p>}
                  <h3 className="mt-1.5 font-display text-[54px] font-light leading-[.95] md:text-[clamp(72px,7.4vw,112px)]">{c.city}</h3>
                  <p className="mt-4 text-[15px] text-ivory/80">{c.address}</p>
                  <div className="mt-1.5"><BranchStatus hours={hours} /></div>
                </Reveal>
                <Reveal delay={0.08} className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 md:mt-0 md:gap-x-8">
                  <Link href={`/reservations?branch=${c.slug}`} className="btn-gold min-h-[52px] px-8">Book</Link>
                  <a href={c.whatsapp} target="_blank" rel="noopener noreferrer" className="lnk eyebrow inline-flex min-h-11 items-center">WhatsApp</a>
                  <a href={c.directions} target="_blank" rel="noopener noreferrer" className="lnk eyebrow inline-flex min-h-11 items-center">Directions</a>
                </Reveal>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
