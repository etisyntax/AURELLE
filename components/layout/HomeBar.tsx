"use client";

import { useEffect, useState, type ReactNode } from "react";

// Keeps the homepage menu on screen all the way down. Over the film and the
// city photographs it is see-through; after them it gets a dark background so it reads on any section.
// (No backdrop blur here: that would trap the full-screen phone menu inside the bar.)
export function HomeBar({ children }: { children: ReactNode }) {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    // The film and the city photographs are dark enough to sit under it bare.
    const next = document.getElementById("menu") ?? document.getElementById("story");
    if (!next) return;
    let frame = 0;
    const check = () => { frame = 0; setSolid(next.getBoundingClientRect().top < innerHeight * 0.14); };
    const ask = () => { frame ||= requestAnimationFrame(check); };
    check();
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
    return () => { removeEventListener("scroll", ask); removeEventListener("resize", ask); cancelAnimationFrame(frame); };
  }, []);
  return <div className="home-bar" data-solid={solid}>{children}</div>;
}
