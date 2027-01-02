"use client";

import Link from "next/link";
import { useState } from "react";
import { Picture } from "@/components/editorial/Picture";
import { Reveal } from "@/components/home/Reveal";

type Dish = { id: string; name: string; note: string | null; price: string; available: boolean; photo?: string | null; alt: string };

// The short menu. Pointing at a dish (or tapping it on a phone) brings up its photograph.
// A photograph is only loaded once somebody asks for it.
export function MenuCardView({ dishes, total, first }: { dishes: Dish[]; total: number; first: number }) {
  const [active, setActive] = useState(first);
  const [seen, setSeen] = useState<number[]>([first]);
  const show = (i: number) => { setActive(i); setSeen((s) => (s.includes(i) ? s : [...s, i])); };
  return (
    <section id="menu" className="bg-ivory pb-32 pt-28 text-brown md:pb-20 md:pt-[116px]">
      <div className="wrap grid items-center gap-12 md:grid-cols-12 md:gap-6">
        <Reveal as="figure" className="md:col-span-6">
          <div className="relative aspect-[4/5] overflow-hidden bg-[#e5dccd]">
            {seen.map((i) => (
              <Picture
                key={dishes[i].id} src={dishes[i].photo} alt={i === active ? dishes[i].alt : ""} label={`${dishes[i].name} photograph`} tone="light"
                className={`!absolute inset-0 text-[#6b5a4e] transition-opacity duration-500 ${i === active ? "z-10 opacity-100" : "opacity-0"}`} sizes="(min-width: 860px) 45vw, 100vw"
              />
            ))}
          </div>
          <figcaption className="mt-3.5 text-[11px] tracking-[0.14em] text-[#6b5a4e]">
            <span className="text-[#8a6a35]">ABOVE</span>&nbsp;&nbsp;{dishes[active].name}
          </figcaption>
        </Reveal>
        <div className="md:col-span-5 md:col-start-8">
          <Reveal><h2 className="text-balance font-display text-[40px] font-light leading-none text-midnight md:text-[64px]">Tonight, in <em>short</em>.</h2></Reveal>
          <ul className="mt-11 border-b border-brown/[0.14]">
            {dishes.map((d, i) => (
              <Reveal as="li" key={d.id} delay={(i % 3) * 0.08} className="border-t border-brown/[0.14]">
                <button type="button" onMouseEnter={() => show(i)} onFocus={() => show(i)} onClick={() => show(i)} aria-pressed={i === active} className={`block w-full py-4 text-left ${d.available ? "" : "opacity-55"}`}>
                  <span className="flex items-baseline gap-3">
                    <span className={`font-display text-[22px] transition-colors duration-200 md:text-[25px] ${i === active ? "text-[#8a6a35]" : "text-midnight"}`}>{d.name}</span>
                    <span className="dots" aria-hidden />
                    <span className="text-[15px] font-medium tabular-nums">{d.price}</span>
                  </span>
                  <span className="mt-0.5 block text-[13px] text-[#6b5a4e]">{d.note}</span>
                </button>
              </Reveal>
            ))}
          </ul>
          <Reveal delay={0.08} className="mt-9 flex flex-wrap items-center gap-7">
            <Link href="/menu" className="btn-dark">{total ? `Full menu, ${total} dishes` : "Full menu"}</Link>
            <Link href="/order" className="lnk eyebrow pb-[5px] text-midnight">Order for delivery</Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
