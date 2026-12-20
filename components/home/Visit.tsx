"use client";

import { useState } from "react";
import { SectionLabel } from "@/components/editorial/SectionLabel";
import type { Branch } from "@/lib/data/public";

export function Visit({ branches, hours }: { branches: Branch[]; hours: { days: string; time: string }[] }) {
  const [i, setI] = useState(0);
  const b = branches[i] ?? branches[0];
  if (!b) return null;
  const directions = b.maps_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.street}, ${b.area}`)}`;
  return (
    <section id="visit" className="border-t border-ivory/10">
      <div className="grid md:grid-cols-12">
        <div className="px-[22px] pb-12 pt-[88px] md:col-span-5 md:py-[130px] md:pl-[max(56px,calc((100vw-1320px)/2+56px))] md:pr-16">
          <SectionLabel no="VI">Visit</SectionLabel>
          <h2 className="mt-[22px] text-balance font-display text-[40px] font-light leading-[1.02] md:text-[58px]">Three cities, <em>one</em> table.</h2>
          <div role="group" aria-label="Choose a branch" className="mt-[34px] flex gap-5 border-b border-ivory/12 md:gap-7">
            {branches.map((x, k) => (
              <button key={x.slug} type="button" aria-pressed={k === i} onClick={() => setI(k)}
                className={`-mb-px min-h-11 border-b pb-3.5 text-[11px] uppercase tracking-[0.24em] transition-colors ${k === i ? "border-gold text-ivory" : "border-transparent text-taupe hover:text-ivory"}`}>
                {x.city}
              </button>
            ))}
          </div>
          <p className="mt-[26px] text-taupe">{b.street}<br />{b.area}</p>
          <div className="mt-[26px] text-[15px]">
            {hours.map((h) => (
              <div key={h.days} className="flex justify-between gap-[18px] border-t border-ivory/12 py-3.5"><span>{h.days}</span><span className="text-taupe tabular-nums">{h.time}</span></div>
            ))}
          </div>
          <div className="eyebrow mt-[30px] flex flex-wrap gap-[26px]">
            <a href={directions} target="_blank" rel="noopener noreferrer" className="lnk pb-1.5">Directions</a>
            <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="lnk pb-1.5">{b.phone}</a>
          </div>
        </div>
        <div className="relative min-h-[380px] overflow-hidden bg-[#15110e] md:col-span-7 md:min-h-[660px]">
          <svg role="img" aria-label={`Map showing AURÉLLE ${b.city} on ${b.street}`} viewBox="0 0 700 660" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
            <path d="M0 520 C140 480 230 560 360 540 S600 470 700 500 L700 660 L0 660 Z" fill="#1d1813" />
            <path d="M0 520 C140 480 230 560 360 540 S600 470 700 500" fill="none" stroke="rgba(198,164,106,0.25)" />
            <g fill="none" stroke="rgba(245,240,232,0.1)"><path d="M60 0 L120 500" /><path d="M250 0 L270 540" /><path d="M430 0 L410 520" /><path d="M590 0 L620 490" /><path d="M0 120 L700 90" /><path d="M0 380 L700 350" /><path d="M0 250 L700 230" /></g>
            <path d="M0 300 C200 280 420 330 700 290" fill="none" stroke="rgba(245,240,232,0.28)" strokeWidth="2.5" />
            <text x="40" y="288" fill="rgba(245,240,232,0.5)" style={{ fontFamily: "var(--font-sans)" }} fontSize="10" letterSpacing="2.5">{b.map_road}</text>
            <text x="350" y="600" textAnchor="middle" fill="rgba(198,164,106,0.8)" style={{ fontFamily: "var(--font-display)" }} fontStyle="italic" fontSize="20">{b.map_water}</text>
            <circle cx="350" cy="304" r="28" fill="none" stroke="rgba(198,164,106,0.35)" />
            <circle cx="350" cy="304" r="7" fill="#C6A46A" />
            <text x="350" y="262" textAnchor="middle" fill="#F5F0E8" style={{ fontFamily: "var(--font-display)" }} fontSize="22" letterSpacing="5">AURÉLLE {b.city.toUpperCase()}</text>
          </svg>
        </div>
      </div>
    </section>
  );
}
