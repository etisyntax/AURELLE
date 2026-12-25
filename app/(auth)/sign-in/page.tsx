import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth/guards";
import { homeFor } from "@/lib/auth/roles";
import { safeNext } from "@/lib/auth/next-path";
import { SignInForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; reason?: string }> }) {
  const sp = await searchParams;
  const profile = await getProfile();
  if (profile) redirect(homeFor(profile.role));
  const next = safeNext(sp.next);
  const staffArea = next?.startsWith("/staff") || next?.startsWith("/admin");

  return (
    <>
      <h1 className="text-center text-[40px]">{staffArea ? "Team sign in" : "Welcome back"}</h1>
      <p className="mb-10 mt-3 text-center text-sm text-ivory/65">
        {staffArea ? "For AURÉLLE staff. Use the email your invite was sent to." : "See your bookings and orders in one place."}
      </p>
      <SignInForm next={next} linkError={sp.error === "link"} reason={sp.reason?.replace(/[^a-z0-9_]/gi, "").slice(0, 40)} />
    </>
  );
}
