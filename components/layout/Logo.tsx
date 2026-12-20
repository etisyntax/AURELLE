import Link from "next/link";
import { clsx } from "clsx";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={clsx("font-display", className)}>
      AUR<span className="text-gold">É</span>LLE
    </span>
  );
}

export function Logo({ withTagline = false, className }: { withTagline?: boolean; className?: string }) {
  return (
    <Link href="/" aria-label="AURÉLLE home" className={clsx("block text-center leading-none", className)}>
      <Wordmark className="block text-[24px] tracking-[0.42em] md:text-[32px] [margin-right:-0.42em]" />
      {withTagline && (
        <span className="mt-2 block text-[9px] tracking-[0.5em] text-ivory/70 [margin-right:-0.5em]">MODERN DINING</span>
      )}
    </Link>
  );
}
