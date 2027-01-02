"use client";

import Link from "next/link";
import { useState } from "react";
import { Picture } from "@/components/editorial/Picture";
import { Reveal } from "@/components/home/Reveal";
import { EXPERIENCE_PHOTOS } from "@/lib/photos";

const EXPERIENCES = [
  { slug: "everyday-fine-dining", title: "Fine Dining", facts: "Lunch and dinner · 1 to 7 guests", line: "Lunch and dinner, unhurried.", cta: "Book a table", href: "/reservations" },
  { slug: "romantic-dining", title: "Romantic Dining", facts: "For two · a quieter corner", line: "Softer light, a quieter corner.", cta: "Book for two", href: "/reservations?guests=2&experience=romantic-dining" },
  { slug: "private-dining", title: "Private Dining", facts: "Up to 14 guests · refundable deposit", line: "A room, a team and a menu of your own.", cta: "Book private dining", href: "/reservations?experience=private-dining" },
  { slug: "corporate-dining", title: "Corporate Dining", facts: "Client dinners · invoicing available", line: "Business hosting, done discreetly.", cta: "Plan an event", href: "/contact?topic=corporate" },
  { slug: "celebrations", title: "Celebrations", facts: "Birthdays and anniversaries", line: "Made personal, never fussy.", cta: "Plan a celebration", href: "/reservations?experience=celebrations" },
];

// Laptop: hovering or focusing a row shows its details beside the list.
// Phone: each row is a link straight to its booking.
export function Experiences() {
  const [active, setActive] = useState(0);
  const current = EXPERIENCES[active];
  return (
    <section id="experiences" className="bg-brown pb-32 pt-28 md:pb-20 md:pt-[116px]">
      <div className="wrap grid items-start gap-8 md:grid-cols-12 md:gap-6">
        <div className="md:col-span-6">
          <Reveal><h2 className="text-balance font-display text-[40px] font-light leading-none md:text-[72px]">An evening for every <em>occasion</em>.</h2></Reveal>
          <ul className="mt-[52px] border-b border-ivory/15">
            {EXPERIENCES.map((e, i) => (
              <Reveal as="li" key={e.slug} delay={(i % 3) * 0.08}>
                <Link
                  href={e.href} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}
                  className="row grid grid-cols-[1fr_auto] items-center gap-4 border-t border-ivory/15 py-5 md:py-[22px]"
                >
                  <span>
                    <span className={`block font-display text-[28px] leading-[1.1] transition-colors duration-200 md:text-[34px] ${i === active ? "md:text-ivory" : "md:text-[#b5aa9b]"}`}>{e.title}</span>
                    <span className="mt-1 block text-[13px] text-[#b5aa9b]">{e.facts}</span>
                  </span>
                  <span aria-hidden className="arrow text-xl">→</span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
        <Reveal delay={0.16} className="sticky top-28 hidden md:col-span-5 md:col-start-8 md:block">
          <Picture src={EXPERIENCE_PHOTOS[current.slug]} alt={`${current.title} at AURÉLLE`} label="Experience photograph" tone="brown" className="aspect-[4/5]" sizes="35vw" />
          <p className="mt-[22px] font-display text-[32px] leading-[1.1]">{current.title}</p>
          <p className="mt-1.5 text-[#cfc4b5]">{current.line}</p>
          <Link href={current.href} className="btn-gold mt-[22px] min-h-[52px] px-[26px]">{current.cta}</Link>
        </Reveal>
      </div>
    </section>
  );
}
