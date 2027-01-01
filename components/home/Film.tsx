"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { ramp, type FilmPhotos } from "@/lib/film";
import { FILM_DISH_SLUGS } from "@/lib/film-dishes";
import { SCENE } from "@/lib/scenes";
import { formatNaira } from "@/lib/money";
import type { MenuItem } from "@/lib/data/public";

// The homepage opening. A tall section with a screen that stays put while the guest
// scrolls; lib/film.ts paints the photographs and this file places the words.
// With reduced motion, or no WebGL, it is an ordinary photograph with the headline,
// the booking bar and nothing hidden (see .film in globals.css).

const COURSES: Record<string, { title: ReactNode; line: string; side: "left" | "right" }> = {
  "aurelle-signature-jollof": { title: <>Jollof, by <em>candlelight</em>.</>, line: "Smoked over wood, with chicken off the grill.", side: "right" },
  "grilled-ribeye-steak": { title: <>Then, the <em>ribeye</em>.</>, line: "Aged, rested, and cut at the last minute.", side: "left" },
  "grilled-tiger-prawns": { title: <>Prawns off the <em>grill</em>.</>, line: "Garlic butter and charred lime.", side: "right" },
  "lagos-old-fashioned": { title: <>Stay for <em>one more</em>.</>, line: "The Lagos Old Fashioned, stirred slowly.", side: "left" },
};

// When each caption appears and leaves, as scroll positions through the film.
const TIMES = [
  [-1, -1, 0.035, 0.07],
  [0.095, 0.115, 0.16, 0.185],
  [0.285, 0.315, 0.39, 0.415],
  [0.495, 0.52, 0.59, 0.615],
  [0.695, 0.72, 0.79, 0.815],
  [0.895, 0.925, 2, 3],
];

export function Film({ photos, dishes, opening, poster }: {
  photos: FilmPhotos; dishes: MenuItem[]; opening: ReactNode; poster: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"waiting" | "playing" | "still">("waiting");

  useEffect(() => {
    const el = root.current, cv = canvas.current;
    if (!el || !cv) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const captions = [...el.querySelectorAll<HTMLElement>("[data-cap]")];
    const shown: number[] = [];
    let stop = () => {}, cancelled = false;

    // The film's last stretch of track belongs to the section that arrives over it.
    const progress = () => {
      const extra = document.documentElement.classList.contains("scenes") ? SCENE * cv.offsetHeight : 0;
      return Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (el.offsetHeight - innerHeight - extra)));
    };
    const place = (p: number) => captions.forEach((c, i) => {
      const [a, b, out, gone] = TIMES[i];
      const v = Number(((i ? ramp(a, b, p) : 1) * (1 - ramp(out, gone, p))).toFixed(3));
      if (shown[i] === v) return;
      shown[i] = v;
      c.style.opacity = v === 1 ? "" : String(v);
      c.style.visibility = v < 0.02 ? "hidden" : "visible";
      // Arrives from just below; leaves upwards, the way the steam is going.
      const inner = c.firstElementChild as HTMLElement | null;
      if (i && inner) inner.style.transform = v === 1 ? "" : `translateY(${((1 - v) * (p < b ? 22 : -22)).toFixed(1)}px)`;
    });
    const still = () => { stop(); stop = () => {}; setState("still"); captions.forEach((c) => c.removeAttribute("style")); shown.length = 0; };

    const begin = async () => {
      if (calm.matches) return still();
      const { startFilm } = await import("@/lib/film");
      if (cancelled) return;
      try {
        const family = getComputedStyle(document.documentElement).getPropertyValue("--font-cormorant") || "Georgia, serif";
        stop = startFilm(cv, { photos, family, progress, onFrame: place, onReady: () => setState("playing"), onFail: still });
      } catch { still(); }
    };
    begin();
    calm.addEventListener("change", still);
    cv.addEventListener("webglcontextlost", still);
    return () => { cancelled = true; calm.removeEventListener("change", still); cv.removeEventListener("webglcontextlost", still); stop(); };
  }, [photos]);

  return (
    <section ref={root} className="film" data-state={state} aria-label="Welcome to AURÉLLE">
      <div className="film-stage">
        {poster}
        <canvas ref={canvas} aria-hidden className="film-canvas" />

        <div data-cap className="film-opening">{opening}</div>

        <div data-cap className="film-cap" data-side="right" hidden={state === "still"} style={{ opacity: 0, visibility: "hidden" }}>
          <div>
            <h2 className="film-title">Your table is <em>ready</em>.</h2>
            <p className="film-line">Come in. The kitchen has been at it since morning.</p>
          </div>
        </div>

        {FILM_DISH_SLUGS.map((slug) => {
          const c = COURSES[slug];
          return (
            <div key={slug} data-cap className="film-cap" data-side={c.side} hidden={state === "still"} style={{ opacity: 0, visibility: "hidden" }}>
              <div>
                <h2 className="film-title">{c.title}</h2>
                <p className="film-line">{c.line}</p>
                <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 max-md:justify-center">
                  <AddDish dish={dishes.find((d) => d.slug === slug)} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Adds one of the dish to the order. A second tap within a moment is ignored. */
function AddDish({ dish }: { dish?: MenuItem }) {
  const cart = useCart();
  const [added, setAdded] = useState(false);
  const lock = useRef(false);
  if (!dish || !dish.is_available) return <Link href="/menu" className="btn-line">See the menu</Link>;
  const inOrder = cart.qtyOf(dish.id) > 0;
  function add() {
    if (lock.current || !dish) return;
    lock.current = true;
    cart.add({ id: dish.id, name: dish.name, price_kobo: dish.price_kobo });
    setAdded(true);
    setTimeout(() => { lock.current = false; setAdded(false); }, 1200);
  }
  return (
    <>
      <button type="button" onClick={add} className="btn-line bg-midnight/40 px-7" aria-live="polite">
        {added ? "Added to order" : <>Order <span className="tabular-nums tracking-[0.08em]">{formatNaira(dish.price_kobo)}</span></>}
      </button>
      {inOrder && <Link href="/order" className="lnk hit eyebrow pb-1">View order</Link>}
    </>
  );
}
