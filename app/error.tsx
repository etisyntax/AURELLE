"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Logo } from "@/components/layout/Logo";

// Shown if a page breaks, instead of the browser's plain "Application error".
export default function PageError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { console.error("[page]", error.digest ?? "", error); }, [error]);
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-[560px] flex-col items-center justify-center px-6 py-16 text-center">
      <Logo className="mb-12" />
      <h1 className="font-display text-[44px] font-light leading-none md:text-[60px]">Something broke on our side.</h1>
      <p className="mt-5 text-ivory/65">Try the page again. If it keeps happening, call or message the restaurant and we&rsquo;ll help you directly.</p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
        <button type="button" onClick={() => window.location.reload()} className="btn-gold">Try again</button>
        <Link href="/contact" className="lnk eyebrow">Contact us</Link>
      </div>
    </main>
  );
}
