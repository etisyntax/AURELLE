"use client";

import Link from "next/link";
import { useState } from "react";
import { Picture } from "@/components/editorial/Picture";
import { SectionLabel } from "@/components/editorial/SectionLabel";

const EXPERIENCES = [
  { slug: "everyday-fine-dining", title: "Fine Dining", line: "Lunch and dinner, unhurried." },
  { slug: "romantic-dining", title: "Romantic Dining", line: "Softer light, a quieter corner." },
  { slug: "private-dining", title: "Private Dining", line: "Fourteen guests, one closed door." },
  { slug: "corporate-dining", title: "Corporate Dining", line: "Business hosting, done discreetly." },
  { slug: "celebrations", title: "Celebrations", line: "Birthdays and anniversaries, made personal." },
];

// Hovering or focusing a row brings it forward and shows its line beside the list.
export function Experiences() {
  const [active, setActive] = useState(0);
  const current = EXPERIENCES[active];
  return (
    <section id="experiences" className="bg-brown py-[88px] md:py-40">
      <div className="wrap grid items-start gap-8 md:grid-cols-12 md:gap-6">
        <div className="md:col-span-6">
          <SectionLabel no="III">Experiences</SectionLabel>
          <h2 className="mt-6 text-balance font-display text-[40px] font-light leading-none md:text-[72px]">An evening for every <em>occasion</em>.</h2>
          <ul className="mt-14 border-b border-ivory/15">
            {EXPERIENCES.map((e, i) => (
              <li key={e.slug}>
                <Link
                  href={`/experiences#${e.slug}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}
                  className="row grid grid-cols-[44px_1fr_auto] items-center gap-3.5 border-t border-ivory/15 py-6"
                >
                  <span className="text-[11px] tracking-[0.24em] text-gold">0{i + 1}</span>
                  <span>
                    <span className={`block font-display text-[34px] leading-[1.1] transition-colors duration-500 ${i === active ? "text-ivory" : "text-taupe"}`}>{e.title}</span>
                    <span className="mt-1 block text-[13px] text-taupe md:hidden">{e.line}</span>
                  </span>
                  <span aria-hidden className="arrow text-xl">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="sticky top-10 hidden md:col-span-5 md:col-start-8 md:block">
          <Picture alt={`${current.title} at AURÉLLE`} label="Experience photograph" tone="brown" className="aspect-[4/5]" sizes="35vw" />
          <div className="mt-6 font-display text-[30px]">{current.title}</div>
          <p className="mt-1.5 text-taupe">{current.line}</p>
        </div>
      </div>
    </section>
  );
}
