import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth/guards";
import { homeFor } from "@/lib/auth/roles";
import { safeNext } from "@/lib/auth/next-path";
import { RegisterForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Create an account" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const profile = await getProfile();
  if (profile) redirect(homeFor(profile.role));

  return (
    <>
      <h1 className="text-center text-[40px]">Create an account</h1>
      <p className="mb-10 mt-3 text-center text-sm text-ivory/65">Book faster and follow your orders.</p>
      <RegisterForm next={safeNext(sp.next)} />
    </>
  );
}
