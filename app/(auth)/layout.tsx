import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col px-6">
      <header className="flex items-center justify-between py-6">
        <Link href="/" className="lnk hit text-sm text-ivory/70">Back to the site</Link>
        <span className="hidden text-[10px] tracking-[0.3em] text-ivory/45 sm:inline">LAGOS · ABUJA · PORT HARCOURT</span>
      </header>
      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center pb-16 pt-4">
        <Logo className="mb-12" />
        {children}
      </main>
    </div>
  );
}
