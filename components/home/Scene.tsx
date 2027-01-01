"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const ease = (t: number) => t * t * (3 - 2 * t);

// A homepage section that arrives the way the dishes do in the film: the screen stays
// still, and as the guest scrolls, steam climbs and leaves the next section behind it.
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
  const steam = useRef<HTMLDivElement>(null);

  useIsoLayoutEffect(() => {
    const el = box.current, content = view.current, mark = el?.querySelector<HTMLElement>(".scene-mark"), cloud = steam.current;
    if (!el || !content || !mark || !cloud || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
      const vh = innerHeight, edge = vh * (1.02 - 1.42 * ease(p));
      const mask = p === 1 ? "" : `linear-gradient(to bottom, transparent ${edge.toFixed(0)}px, #000 ${(edge + vh * 0.34).toFixed(0)}px)`;
      content.style.opacity = p === 0 ? "0" : "";
      content.style.pointerEvents = p < 0.6 ? "none" : "";
      content.style.maskImage = mask;
      content.style.webkitMaskImage = mask;
      const on = p > 0 && p < 1;
      cloud.style.visibility = on ? "visible" : "hidden";
      if (on) {
        const cloudY = edge + vh * 0.14 - cloud.offsetHeight * 0.5;
        (cloud.firstElementChild as HTMLElement).style.transform = `translate3d(${(-12 + p * 9).toFixed(2)}%, ${cloudY.toFixed(1)}px, 0) scale(${(1.04 + p * 0.14).toFixed(3)})`;
        cloud.style.opacity = Math.min(1, p * 6, (1 - p) * 6).toFixed(3);
      }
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
          <div ref={view} className="scene-view">{children}</div>
          <div ref={steam} className="scene-steam" aria-hidden><div /></div>
        </div>
      </div>
    </div>
  );
}
