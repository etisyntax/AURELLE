import type { Metadata } from "next";
import { Logo } from "@/components/layout/Logo";
import { FinishLink } from "@/components/auth/FinishLink";
import { safeNext } from "@/lib/auth/next-path";

export const metadata: Metadata = { title: "Signing you in", robots: { index: false, follow: false }, referrer: "no-referrer" };

// Where the links in our emails land. The sign-in part sits after the # in the
// address, which browsers never send to a server, so the page itself reads it.
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next) ?? "/account";
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-[420px] flex-col justify-center px-6 py-16 text-center">
      <Logo className="mb-12" />
      <FinishLink next={next} />
    </main>
  );
}
