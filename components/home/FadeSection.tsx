"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A whole section, background included, that fades in as it is scrolled to and out again
// on the way back. It follows the scroll, like the film above it, rather than playing once.
// The outer box never moves, so links to a section still land in the right place.
export function FadeSection({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current, moving = inner.current;
    if (!el || !moving || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, shown = -1;
    const draw = () => {
      frame = 0;
      const vh = innerHeight, t = Math.min(1, Math.max(0, (vh * 0.96 - el.getBoundingClientRect().top) / (vh * 0.56)));
      const v = Number((t * t * (3 - 2 * t)).toFixed(3));
      if (v === shown) return;
      shown = v;
      moving.style.opacity = v === 1 ? "" : String(v);
      moving.style.transform = v === 1 ? "" : `translateY(${((1 - v) * 70).toFixed(1)}px)`;
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    draw();
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
    return () => { removeEventListener("scroll", ask); removeEventListener("resize", ask); cancelAnimationFrame(frame); };
  }, []);
  return <div ref={box} className="overflow-x-clip"><div ref={inner}>{children}</div></div>;
}
