"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

// One day in the kitchen. The screen holds still while the hour and the photograph
// change with the scroll. With reduced motion it is a plain list of four moments.
const HOURS = [
  { at: "6am", title: "Market first.", line: "Tomatoes, tatashe and rodo, chosen by hand while it is still cool.", src: "/film/market.webp", alt: "A trader behind baskets of red peppers and tomatoes" },
  { at: "11am", title: "The stocks go on.", line: "They need the afternoon. Nobody rushes them.", src: "/film/pots.webp", alt: "Cast iron pots on a dark stove" },
  { at: "4pm", title: "Wood, not gas.", line: "An hour to burn down to the heat the grill likes.", src: "/film/coal.webp", alt: "Sparks rising from burning charcoal" },
  { at: "8pm", title: "Then you sit down.", line: "Everything on the table began that morning.", src: "/film/table.webp", alt: "A long table laid with flowers and candles" },
];
const ramp = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function KitchenDay() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = [...el.querySelectorAll<HTMLElement>("[data-words]")], pics = [...el.querySelectorAll<HTMLElement>("[data-pic]")];
    let frame = 0;
    const draw = () => {
      frame = 0;
      const r = el.getBoundingClientRect(), vh = innerHeight;
      if (r.top > vh * 1.2 || r.bottom < -vh * 0.2) return;
      const t = Math.min(1, Math.max(0, -r.top / (r.height - vh))) * HOURS.length;
      pics.forEach((p, i) => {
        const on = i ? ramp(i - 0.28, i + 0.16, t) : 1;
        p.style.clipPath = on >= 1 ? "none" : `inset(${((1 - on) * 100).toFixed(2)}% 0 0 0)`;
        const img = p.querySelector("img"); if (img) img.style.transform = `scale(${(1.14 - 0.1 * Math.min(1, Math.max(0, (t - i + 0.4) / 1.4))).toFixed(4)})`;
      });
      words.forEach((w, i) => {
        const v = (i ? ramp(i - 0.06, i + 0.08, t) : 1) * (i < HOURS.length - 1 ? 1 - ramp(i + 0.8, i + 0.92, t) : 1);
        w.style.opacity = v.toFixed(3); w.style.visibility = v < 0.02 ? "hidden" : "visible";
      });
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    draw();
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
    return () => { removeEventListener("scroll", ask); removeEventListener("resize", ask); cancelAnimationFrame(frame); };
  }, []);

  return (
    <section ref={root} className="day" aria-label="A day in the kitchen">
      <div className="day-stage">
        {HOURS.map((h) => (
          <div key={h.at} className="day-item">
            <div data-words className="day-words">
              <p className="font-display text-[72px] font-light leading-[0.9] lining-nums tracking-[-0.03em] md:text-[clamp(96px,12vw,190px)]">{h.at}</p>
              <h2 className="mt-4 font-display text-[30px] font-light md:mt-8 md:text-[44px]"><em>{h.title}</em></h2>
              <p className="mt-2.5 max-w-[34ch] text-[#b5aa9b] md:mt-4">{h.line}</p>
            </div>
            <div data-pic className="day-pic"><Image src={h.src} alt={h.alt} fill sizes="(min-width: 860px) 56vw, 100vw" className="object-cover" /></div>
          </div>
        ))}
      </div>
    </section>
  );
}
