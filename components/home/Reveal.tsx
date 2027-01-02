"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

// Fades a piece of a section in, rising slightly, the first time it scrolls into view.
// The page itself scrolls normally. Give neighbours a small delay so they follow each other.
// The hidden state lives in globals.css and only applies when scripts run and motion is allowed.
export function Reveal({ as = "div", delay = 0, still, className = "", children }: {
  as?: "div" | "li" | "figure"; delay?: number;
  /** Fade only, without rising. For photographs that fill the screen. */
  still?: boolean; className?: string; children: ReactNode;
}) {
  const Tag = as as "div";
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      el.dataset.seen = "";
      watch.disconnect();
    }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return <Tag ref={ref} data-reveal={still ? "still" : "up"} className={className} style={{ "--delay": `${delay}s` } as CSSProperties}>{children}</Tag>;
}
