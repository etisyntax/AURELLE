"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { clsx } from "clsx";
import { CalendarDays, ChefHat, UtensilsCrossed } from "lucide-react";

const TABS = [
  { href: "/staff", label: "Bookings", icon: CalendarDays },
  { href: "/staff/orders", label: "Orders", icon: ChefHat },
  { href: "/staff/menu", label: "Menu", icon: UtensilsCrossed },
] as const;

function useBranchQuery() {
  const branch = useSearchParams().get("branch");
  return branch ? `?branch=${encodeURIComponent(branch)}` : "";
}

function isActive(pathname: string, href: string) {
  return href === "/staff" ? pathname === "/staff" : pathname.startsWith(href);
}

export function StaffTabs({ liveOrders }: { liveOrders: number }) {
  const pathname = usePathname();
  const q = useBranchQuery();
  return (
    <nav aria-label="Staff" className="hidden items-center gap-1 md:flex">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href + q} aria-current={isActive(pathname, t.href) ? "page" : undefined}
          className={clsx("press relative px-4 py-2 text-sm",
            isActive(pathname, t.href) ? "text-ivory" : "text-ivory/55 hover:text-ivory")}>
          {t.label}
          {t.href === "/staff/orders" && liveOrders > 0 && (
            <span className="ml-2 inline-flex min-w-5 justify-center bg-gold px-1 text-[11px] font-medium tabular-nums text-midnight">{liveOrders}</span>
          )}
          {isActive(pathname, t.href) && <span className="absolute inset-x-4 -bottom-[17px] h-px bg-gold" />}
        </Link>
      ))}
    </nav>
  );
}

export function StaffBottomTabs({ liveOrders }: { liveOrders: number }) {
  const pathname = usePathname();
  const q = useBranchQuery();
  return (
    <nav aria-label="Staff" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-ivory/10 bg-midnight/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {TABS.map(({ href, label, icon: Icon }) => {
        const on = isActive(pathname, href);
        return (
          <Link key={href} href={href + q} aria-current={on ? "page" : undefined}
            className={clsx("press relative flex flex-col items-center gap-1 py-2.5 text-[11px]", on ? "text-gold" : "text-ivory/60")}>
            <span className="relative">
              <Icon size={20} strokeWidth={1.5} aria-hidden />
              {href === "/staff/orders" && liveOrders > 0 && (
                <span className="absolute -right-3 -top-1.5 min-w-4 bg-gold px-1 text-center text-[10px] font-medium leading-4 tabular-nums text-midnight">{liveOrders}</span>
              )}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function KitchenSwitch({ branches, current, allowAll = true }: { branches: { slug: string; city: string }[]; current: string | null; allowAll?: boolean }) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const hrefFor = (slug: string | null) => {
    const next = new URLSearchParams(sp.toString());
    if (slug) next.set("branch", slug); else next.delete("branch");
    const s = next.toString();
    return s ? `${pathname}?${s}` : pathname;
  };
  const opts = [...(allowAll ? [{ slug: null as string | null, city: "All" }] : []), ...branches];
  return (
    <div role="group" aria-label="Kitchen" className="flex border border-ivory/15 text-xs">
      {opts.map((b) => (
        <Link key={b.slug ?? "all"} href={hrefFor(b.slug)} aria-current={current === b.slug ? "true" : undefined}
          className={clsx("press whitespace-nowrap px-3 py-2",
            current === b.slug ? "bg-ivory text-midnight" : "text-ivory/65 hover:text-ivory")}>
          {b.city === "Port Harcourt" ? "PH" : b.city}
        </Link>
      ))}
    </div>
  );
}
