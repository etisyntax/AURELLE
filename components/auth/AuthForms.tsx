"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signIn, register, type AuthState } from "@/app/actions/auth";

const tag = "text-[10px] tracking-[0.3em] text-gold";
const fieldBox =
  "mt-1.5 w-full border-b border-ivory/25 bg-transparent py-3 text-base text-ivory placeholder:text-ivory/40 focus:border-gold focus:outline-none aria-[invalid=true]:border-gold";

function PasswordField({ id, autoComplete, invalid }: { id: string; autoComplete: string; invalid: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <label className="block" htmlFor={id}>
      <span className="flex items-baseline justify-between">
        <span className={tag}>PASSWORD</span>
        <button type="button" onClick={() => setShow((s) => !s)} className="press text-[11px] text-ivory/60 underline-offset-4 hover:underline"
          aria-controls={id} aria-pressed={show}>
          {show ? "Hide" : "Show"}
        </button>
      </span>
      <input id={id} name="password" type={show ? "text" : "password"} autoComplete={autoComplete} required
        aria-invalid={invalid} className={fieldBox} />
    </label>
  );
}

function ErrorLine({ state }: { state: AuthState }) {
  if (!state?.error) return <span aria-live="polite" className="-my-3" />;
  return <p role="alert" className="-my-2 text-sm text-gold">{state.error}</p>;
}

export function SignInForm({ next, linkError }: { next: string | null; linkError: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn,
    linkError ? { error: "That link has expired or was already used. Sign in, or register again." } : null);

  return (
    <form action={action} className="grid gap-7" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <label className="block" htmlFor="a-email">
        <span className={tag}>EMAIL</span>
        <input id="a-email" name="email" defaultValue={state?.values?.email} type="email" inputMode="email" autoComplete="email" required spellCheck={false}
          aria-invalid={state?.field === "email"} className={fieldBox} placeholder="you@example.com" />
      </label>
      <PasswordField id="a-password" autoComplete="current-password" invalid={state?.field === "password"} />
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className="btn-gold w-full disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-center text-sm text-ivory/65">
        New here?{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="lnk text-ivory">Create an account</Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string | null }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(register, null);

  if (state?.sent) {
    return (
      <div className="text-center" role="status">
        <p className={tag}>CHECK YOUR EMAIL</p>
        <p className="mt-4 text-lg">We sent a link to <span className="text-gold">{state.sent}</span>.</p>
        <p className="mt-3 text-sm text-ivory/65">Open it on this phone or laptop to finish. It can take a minute to arrive, so check spam too.</p>
        <Link href="/sign-in" className="btn-line mt-8 inline-flex">Back to sign in</Link>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-7" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <label className="block" htmlFor="a-name">
        <span className={tag}>FULL NAME</span>
        <input id="a-name" name="name" defaultValue={state?.values?.name} autoComplete="name" required aria-invalid={state?.field === "name"} className={fieldBox} placeholder="Adaeze Okafor" />
      </label>
      <label className="block" htmlFor="a-phone">
        <span className={tag}>PHONE</span>
        <input id="a-phone" name="phone" defaultValue={state?.values?.phone} type="tel" inputMode="tel" autoComplete="tel" required aria-invalid={state?.field === "phone"} className={fieldBox} placeholder="0803 000 0000" />
      </label>
      <label className="block" htmlFor="a-email">
        <span className={tag}>EMAIL</span>
        <input id="a-email" name="email" defaultValue={state?.values?.email} type="email" inputMode="email" autoComplete="email" required spellCheck={false}
          aria-invalid={state?.field === "email"} className={fieldBox} placeholder="you@example.com" />
      </label>
      <div>
        <PasswordField id="a-password" autoComplete="new-password" invalid={state?.field === "password"} />
        <p className="mt-2 text-xs text-ivory/50">At least 8 characters.</p>
      </div>
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className="btn-gold w-full disabled:opacity-60">
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-center text-sm text-ivory/65">
        Already have one?{" "}
        <Link href={next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"} className="lnk text-ivory">Sign in</Link>
      </p>
    </form>
  );
}
