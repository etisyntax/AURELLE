"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, MenuBookIcon, CalendarIcon, BagIcon, PinIcon } from "@/components/ui/icons";

const ITEMS = [
  { href: "/", label: "Home", Icon: HomeIcon, match: (p: string) => p === "/" },
  { href: "/menu", label: "Menu", Icon: MenuBookIcon, match: (p: string) => p.startsWith("/menu") },
  { href: "/reservations", label: "Reserve", Icon: CalendarIcon, match: (p: string) => p.startsWith("/reservations") },
  { href: "/order", label: "Order", Icon: BagIcon, match: (p: string) => p.startsWith("/order") },
  { href: "/#cities", label: "Visit", Icon: PinIcon, match: () => false },
];

// Phone-only floating bar: icons, with the current page shown as a labelled pill.
// Sits above the iPhone home indicator using the safe-area inset.
export function BottomNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav
      aria-label="Quick links"
      className="bottom-nav fixed left-1/2 z-40 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-ivory/15 bg-midnight/95 p-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.5)] md:hidden"
      style={{ bottom: "max(16px, env(safe-area-inset-bottom))" }}
    >
      {ITEMS.map(({ href, label, Icon, match }) => {
        const on = match(pathname);
        return on ? (
          <Link key={label} href={href} aria-current="page" className="inline-flex h-[46px] items-center gap-2 rounded-full bg-ivory pl-3.5 pr-[18px] text-[11px] uppercase tracking-[0.18em] text-midnight">
            <Icon />{label}
          </Link>
        ) : (
          <Link key={label} href={href} aria-label={label} className="inline-flex h-[46px] w-[50px] items-center justify-center rounded-full text-ivory">
            <Icon />
          </Link>
        );
      })}
    </nav>
  );
}
