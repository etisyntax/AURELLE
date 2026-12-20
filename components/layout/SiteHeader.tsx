import Link from "next/link";
import { clsx } from "clsx";
import { Logo } from "@/components/layout/Logo";
import { MobileMenu } from "@/components/layout/MobileMenu";

const NAV = [
  { href: "/menu", label: "Menu" },
  { href: "/#story", label: "Story" },
  { href: "/#experiences", label: "Experiences" },
  { href: "/#visit", label: "Visit" },
];

// "hero" floats over the homepage photograph; "solid" sits on inner pages.
export function SiteHeader({ variant = "solid", active }: { variant?: "hero" | "solid"; active?: string }) {
  return (
    <header
      className={clsx(
        "wrap relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-4",
        variant === "hero" ? "pt-8 md:pt-[52px]" : "border-b border-ivory/10 py-6 md:py-8",
      )}
    >
      <nav aria-label="Main" className="eyebrow hidden gap-[34px] md:flex">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={clsx("lnk", active === n.label && "text-gold")} aria-current={active === n.label ? "page" : undefined}>
            {n.label}
          </Link>
        ))}
      </nav>
      <span className="md:hidden" aria-hidden />
      <Logo withTagline={variant === "hero"} />
      <div className="flex items-center justify-end gap-[26px]">
        <Link href="/order" className="lnk eyebrow hidden pb-1 md:inline">Order Online</Link>
        <Link href="/reservations" className="btn-gold hidden min-h-12 px-6 md:inline-flex">Reserve</Link>
        <MobileMenu />
      </div>
    </header>
  );
}
