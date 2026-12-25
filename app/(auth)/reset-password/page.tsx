import type { Metadata } from "next";
import Link from "next/link";
import { getProfile } from "@/lib/auth/guards";
import { NewPasswordForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Choose a new password" };

// Reached from the reset email: /auth/callback signs the person in with the
// one-time link, then sends them here to choose a new password.
export default async function Page() {
  const profile = await getProfile();
  if (!profile) {
    return (
      <div className="text-center">
        <h1 className="text-[40px]">This link has expired</h1>
        <p className="mt-3 text-sm text-ivory/65">Reset links work once and only for an hour.</p>
        <Link href="/forgot-password" className="btn-gold mt-8 inline-flex">Send a new link</Link>
      </div>
    );
  }
  return (
    <>
      <h1 className="text-center text-[40px]">Choose a new password</h1>
      <p className="mb-10 mt-3 text-center text-sm text-ivory/65">For {profile.email}</p>
      <NewPasswordForm />
    </>
  );
}
