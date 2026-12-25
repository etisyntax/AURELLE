"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { BarChart3, Users, BookOpen, ChefHat, Mail } from "lucide-react";

const TABS = [
  { href: "/admin", label: "Takings", icon: BarChart3 },
  { href: "/admin/team", label: "Team", icon: Users },
  { href: "/admin/menu", label: "Menu", icon: BookOpen },
  { href: "/admin/messages", label: "Messages", icon: Mail },
] as const;

const on = (pathname: string, href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

export function AdminTabs({ unread }: { unread: number }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="hidden items-center gap-1 md:flex">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={on(pathname, t.href) ? "page" : undefined}
          className={clsx("press relative px-4 py-2 text-sm", on(pathname, t.href) ? "text-ivory" : "text-ivory/55 hover:text-ivory")}>
          {t.label}
          {t.href === "/admin/messages" && unread > 0 && (
            <span className="ml-2 inline-flex min-w-5 justify-center bg-gold px-1 text-[11px] font-medium tabular-nums text-midnight">{unread}</span>
          )}
          {on(pathname, t.href) && <span className="absolute inset-x-4 -bottom-[17px] h-px bg-gold" />}
        </Link>
      ))}
    </nav>
  );
}

export function AdminBottomTabs({ unread }: { unread: number }) {
  const pathname = usePathname();
  const all = [...TABS, { href: "/staff/orders", label: "Kitchens", icon: ChefHat }];
  return (
    <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 print:hidden border-t border-ivory/10 bg-midnight/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {all.map(({ href, label, icon: Icon }) => {
        const active = on(pathname, href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={clsx("press flex flex-col items-center gap-1 py-2.5 text-[11px]", active ? "text-gold" : "text-ivory/60")}>
            <span className="relative">
              <Icon size={20} strokeWidth={1.5} aria-hidden />
              {href === "/admin/messages" && unread > 0 && (
                <span className="absolute -right-3 -top-1.5 min-w-4 bg-gold px-1 text-center text-[10px] font-medium leading-4 tabular-nums text-midnight">{unread}</span>
              )}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
