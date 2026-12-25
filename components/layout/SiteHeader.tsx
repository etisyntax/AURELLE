import Link from "next/link";
import { clsx } from "clsx";
import { Logo } from "@/components/layout/Logo";
import { MobileMenu } from "@/components/layout/MobileMenu";

const NAV = [
  { href: "/menu", label: "Menu" },
  { href: "/experiences", label: "Experiences" },
  { href: "/experiences#private-dining", label: "Private Dining" },
  { href: "/#cities", label: "Visit" },
];

// "hero" floats over the homepage photograph; "solid" sits on inner pages.
export function SiteHeader({ variant = "solid", active }: { variant?: "hero" | "solid"; active?: string }) {
  return (
    <header
      className={clsx(
        "wrap relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-4",
        variant === "hero" ? "pt-[34px] md:pt-12" : "border-b border-ivory/10 py-6 md:py-8",
      )}
    >
      <nav aria-label="Main" className="eyebrow hidden gap-7 whitespace-nowrap lg:flex xl:gap-8">
        {NAV.map((n) => (
          <Link key={n.label} href={n.href} className={clsx("lnk", n.label === "Private Dining" && "hidden xl:inline", active === n.label && "text-gold")} aria-current={active === n.label ? "page" : undefined}>
            {n.label}
          </Link>
        ))}
      </nav>
      <span className="lg:hidden" aria-hidden />
      <Logo />
      <div className="flex items-center justify-end gap-6">
        <Link href="/account" className="lnk eyebrow hidden whitespace-nowrap pb-1 xl:inline">Account</Link>
        <Link href="/order" className="lnk eyebrow hidden whitespace-nowrap pb-1 lg:inline">Order Online</Link>
        <Link href="/reservations" className="btn-gold hidden min-h-12 px-[22px] md:inline-flex">Reserve</Link>
        <MobileMenu />
      </div>
    </header>
  );
}
