"use client";

import { useState } from "react";
import { SectionLabel } from "@/components/editorial/SectionLabel";
import type { Review } from "@/lib/data/public";

export function Reviews({ reviews }: { reviews: Review[] }) {
  const [i, setI] = useState(0);
  const n = reviews.length;
  if (!n) return null;
  const r = reviews[i];
  const pad = (x: number) => String(x).padStart(2, "0");
  return (
    <section aria-roledescription="carousel" aria-label="Guest reviews" className="py-[88px] text-center md:py-40">
      <div className="wrap">
        <SectionLabel no="V" center>Guests</SectionLabel>
        <figure className="mx-auto mt-9 max-w-[960px]">
          <blockquote aria-live="polite" className="min-h-[140px] text-balance font-display text-[32px] font-light italic leading-[1.16] md:text-[52px]">
            “{r.body}”
          </blockquote>
          <figcaption className="eyebrow mt-[30px] text-taupe">{r.author_name}</figcaption>
        </figure>
        {n > 1 && (
          <div className="mt-9 flex items-center justify-center gap-[18px]">
            <button type="button" aria-label="Previous review" onClick={() => setI((i - 1 + n) % n)} className="h-[50px] w-[50px] rounded-full border border-ivory/30 transition-colors hover:border-gold hover:text-gold">←</button>
            <span className="min-w-16 text-[11px] tracking-[0.3em] text-taupe tabular-nums">{pad(i + 1)} / {pad(n)}</span>
            <button type="button" aria-label="Next review" onClick={() => setI((i + 1) % n)} className="h-[50px] w-[50px] rounded-full border border-ivory/30 transition-colors hover:border-gold hover:text-gold">→</button>
          </div>
        )}
      </div>
    </section>
  );
}
