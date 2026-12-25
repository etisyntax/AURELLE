import type { Metadata } from "next";
import { ForgotForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Reset your password" };

export default function Page() {
  return (
    <>
      <h1 className="text-center text-[40px]">Forgot your password?</h1>
      <p className="mb-10 mt-3 text-center text-sm text-ivory/65">Enter your email and we&rsquo;ll send you a link to choose a new one.</p>
      <ForgotForm />
    </>
  );
}
