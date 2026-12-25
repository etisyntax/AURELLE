import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

// Shown for any address that doesn't exist, with the ways back a guest most likely wants.
export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-6 py-20 text-center">
      <Logo className="mb-14" />
      <p className="text-[10px] tracking-[0.3em] text-gold">PAGE NOT FOUND</p>
      <h1 className="mt-5 font-display text-[48px] font-light leading-[0.95] md:text-[72px]">This table isn&rsquo;t <em>set</em>.</h1>
      <p className="mt-5 max-w-[420px] text-taupe">The page you were looking for has moved or never existed. These will get you where you&rsquo;re going.</p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/reservations" className="btn-gold">Book a table</Link>
        <Link href="/menu" className="btn-line">See the menu</Link>
      </div>
      <Link href="/" className="lnk hit mt-8 text-sm text-ivory/70">Back to the homepage</Link>
    </main>
  );
}
