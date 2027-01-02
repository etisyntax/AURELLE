"use client";

import { useState } from "react";
import { Reveal } from "@/components/home/Reveal";
import type { Review } from "@/lib/data/public";

export function Reviews({ reviews }: { reviews: Review[] }) {
  const [i, setI] = useState(0);
  const n = reviews.length;
  if (!n) return null;
  const r = reviews[i];
  const pad = (x: number) => String(x).padStart(2, "0");
  return (
    <section id="reviews" aria-roledescription="carousel" aria-label="Guest reviews" className="bg-midnight py-28 text-center">
      <div className="wrap">
        <Reveal><p className="eyebrow tracking-[0.3em] text-gold">From our guests</p></Reveal>
        <Reveal as="figure" delay={0.08} className="mx-auto mt-9 max-w-[960px]">
          <blockquote aria-live="polite" className="min-h-[140px] text-balance font-display text-[32px] font-light italic leading-[1.16] md:text-[52px]">
            “{r.body}”
          </blockquote>
          <figcaption className="eyebrow mt-[30px] text-taupe">{r.author_name}</figcaption>
        </Reveal>
        {n > 1 && (
          <Reveal delay={0.16} className="mt-9 flex items-center justify-center gap-[18px]">
            <button type="button" aria-label="Previous review" onClick={() => setI((i - 1 + n) % n)} className="press h-12 w-12 rounded-full border border-ivory/30 hover:border-gold hover:text-gold">←</button>
            <span className="min-w-16 text-[11px] tracking-[0.3em] text-taupe tabular-nums">{pad(i + 1)} / {pad(n)}</span>
            <button type="button" aria-label="Next review" onClick={() => setI((i + 1) % n)} className="press h-12 w-12 rounded-full border border-ivory/30 hover:border-gold hover:text-gold">→</button>
          </Reveal>
        )}
      </div>
    </section>
  );
}
