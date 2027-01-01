"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** 0 before a, 1 after b, eased in between. */
const ramp = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// A homepage section that arrives in place: the screen stays still, and as the guest
// scrolls, the section before it dims away and this one rises into view. The steam is
// kept for the food, in the film above. Scrolling back plays it backwards.
//
//   box    a tall track that starts one screen early, on top of the section before it
//   track  holds still at the end, while the next section arrives over it
//   pin    holds still at the start, while this section arrives; longer sections then
//          scroll normally until their end
//
// Everything is ordinary page flow until the script switches it on, and stays that way
// with reduced motion, so nothing is ever hidden from someone who cannot see the effect.
export function Scene({ id, last, children }: { id: string; last?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const dark = useRef<HTMLDivElement>(null);

  useIsoLayoutEffect(() => {
    const el = box.current, content = view.current, mark = el?.querySelector<HTMLElement>(".scene-mark"), veil = dark.current;
    if (!el || !content || !mark || !veil || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.classList.add("scenes");

    const measure = () => el.style.setProperty("--content", `${content.offsetHeight}px`);
    measure();
    const size = new ResizeObserver(measure);
    size.observe(content);

    let frame = 0, shown = -1;
    const draw = () => {
      frame = 0;
      const length = mark.offsetTop || 1, t = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / length));
      const p = Math.round(t * 1000) / 1000;
      if (p === shown) return;
      shown = p;
      // The old section is gone before the new one is readable, so words never sit on words.
      const on = p > 0 && p < 1, seen = ramp(0.34, 0.94, p);
      veil.style.opacity = on ? ramp(0, 0.44, p).toFixed(3) : "0";
      content.style.opacity = seen === 1 ? "" : seen.toFixed(3);
      content.style.pointerEvents = p < 0.6 ? "none" : "";
      // Only what is inside the section moves; its background stays put.
      const inside = content.firstElementChild?.firstElementChild as HTMLElement | null;
      if (inside) inside.style.transform = seen === 1 ? "" : `translate3d(0, ${((1 - seen) * innerHeight * 0.11).toFixed(1)}px, 0)`;
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    // Tabbing into a section that has not arrived yet brings it in.
    const focus = () => { if (shown < 1) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + mark.offsetTop + 2, behavior: "instant" }); };
    draw();
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
    content.addEventListener("focusin", focus);
    if (location.hash === `#${id}`) requestAnimationFrame(() => mark.scrollIntoView());
    return () => {
      size.disconnect(); cancelAnimationFrame(frame);
      removeEventListener("scroll", ask); removeEventListener("resize", ask); content.removeEventListener("focusin", focus);
      document.documentElement.classList.remove("scenes");
    };
  }, [id]);

  return (
    <div ref={box} className="scene" data-last={last || undefined} style={{ "--content": "100vh" } as CSSProperties}>
      <span id={id} className="scene-mark" aria-hidden />
      <div className="scene-track">
        <div ref={pin} className="scene-pin">
          <div ref={dark} className="scene-veil" aria-hidden />
          <div ref={view} className="scene-view">{children}</div>
        </div>
      </div>
    </div>
  );
}
