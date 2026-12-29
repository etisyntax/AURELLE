"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/layout/Logo";

const LINKS = [
  { href: "/menu", label: "Menu" },
  { href: "/#story", label: "Our Kitchen" },
  { href: "/experiences", label: "Experiences" },
  { href: "/order", label: "Order Online" },
  { href: "/#cities", label: "Visit" },
  { href: "/contact", label: "Contact" },
  { href: "/account", label: "Your Account" },
];

// Full-screen menu for phones. Locks page scroll while open; Escape closes it.
export function MobileMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <>
      <button
        type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}
        className="inline-flex h-12 w-12 items-center justify-center border border-ivory/35 text-ivory lg:hidden"
      >
        <svg width="18" height="9" viewBox="0 0 18 9" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden><path d="M0 1h18M0 8h18" /></svg>
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Menu" className="sheet-up fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain bg-midnight px-[22px] pb-10 pt-7">
          <div className="flex items-center justify-between">
            <Wordmark className="text-2xl tracking-[0.42em]" />
            <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="inline-flex h-12 w-12 items-center justify-center border border-ivory/35 text-xl">×</button>
          </div>
          <nav aria-label="Mobile" className="mb-10 mt-16 flex shrink-0 flex-col">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-ivory/10 py-5 font-display text-4xl font-light">
                {l.label}
              </Link>
            ))}
          </nav>
          <Link href="/reservations" onClick={() => setOpen(false)} className="btn-gold mt-auto w-full min-h-14 shrink-0">Reserve a Table</Link>
        </div>
      )}
    </>
  );
}
