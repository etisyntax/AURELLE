"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import { signIn, register, requestPasswordReset, setNewPassword, type AuthState } from "@/app/actions/auth";

const tag = "text-[10px] tracking-[0.3em] text-gold";
const fieldBox =
  "mt-1.5 w-full border-b border-ivory/25 bg-transparent py-3 text-base text-ivory placeholder:text-ivory/40 focus:border-gold focus:outline-none aria-[invalid=true]:border-gold";

function PasswordField({ id, autoComplete, invalid }: { id: string; autoComplete: string; invalid: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <label className="block" htmlFor={id}>
      <span className="flex items-baseline justify-between">
        <span className={tag}>PASSWORD</span>
        <button type="button" onClick={() => setShow((s) => !s)} className="press hit text-[11px] text-ivory/60 underline-offset-4 hover:underline"
          aria-controls={id} aria-pressed={show}>
          {show ? "Hide" : "Show"}
        </button>
      </span>
      <input id={id} name="password" type={show ? "text" : "password"} autoComplete={autoComplete} required
        aria-invalid={invalid} className={fieldBox} />
    </label>
  );
}

// The warning box above each form's button. It scrolls into view so nobody has to
// hunt for it, and offers the next step as buttons when there is a clear one.
function ErrorLine({ state, next = null }: { state: AuthState; next?: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state?.error) box.current?.scrollIntoView({ block: "center", behavior: "auto" });
  }, [state]);
  if (!state?.error) return null;
  const signInHref = next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in";
  return (
    <div ref={box} role="alert" className="border border-gold bg-gold/10 p-4">
      <p className="flex items-start gap-3 text-base leading-snug text-ivory">
        <CircleAlert size={20} strokeWidth={1.75} className="mt-px shrink-0 text-gold" aria-hidden />
        <span>{state.error}</span>
      </p>
      {state.kind === "exists" && (
        <>
          <p className="mt-2 pl-8 text-sm text-ivory/75">Sign in instead. If you don&rsquo;t remember the password, you can choose a new one.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Link href={signInHref} className="btn-gold px-3">Sign in</Link>
            <Link href="/forgot-password" className="btn-line px-3">Reset password</Link>
          </div>
        </>
      )}
    </div>
  );
}

// Plain words for the reasons a sign-in link can fail.
function linkMessage(reason?: string) {
  if (reason === "otp_expired") return "That link has expired or was already used. Ask for a new one.";
  if (reason && /verifier|pkce|flow_state/i.test(reason)) return "That link was opened in a different browser from the one that asked for it. Open it in the same browser, or ask for a new one here.";
  return "That link didn't work. Ask for a new one, or sign in.";
}

export function SignInForm({ next, linkError, reason }: { next: string | null; linkError: boolean; reason?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn,
    linkError ? { error: `${linkMessage(reason)}${reason ? ` (${reason})` : ""}` } : null);

  return (
    <form action={action} className="grid gap-7" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <label className="block" htmlFor="a-email">
        <span className={tag}>EMAIL</span>
        <input id="a-email" name="email" defaultValue={state?.values?.email} type="email" inputMode="email" autoComplete="email" required spellCheck={false}
          aria-invalid={state?.field === "email"} className={fieldBox} placeholder="you@example.com" />
      </label>
      <div>
        <PasswordField id="a-password" autoComplete="current-password" invalid={state?.field === "password"} />
        <Link href="/forgot-password" className="lnk hit mt-3 inline-block text-xs text-ivory/60">Forgot your password?</Link>
      </div>
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className="btn-gold w-full disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-center text-sm text-ivory/65">
        New here?{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="lnk hit text-ivory">Create an account</Link>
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
        <p className="mt-3 text-sm text-ivory/65">Open it on any phone or laptop to finish. It can take a minute to arrive, so check spam too.</p>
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
      <ErrorLine state={state} next={next} />
      <button type="submit" disabled={pending} className="btn-gold w-full disabled:opacity-60">
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-center text-sm text-ivory/65">
        Already have one?{" "}
        <Link href={next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"} className="lnk hit text-ivory">Sign in</Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, null);
  if (state?.sent) {
    return (
      <div className="text-center" role="status">
        <p className={tag}>CHECK YOUR EMAIL</p>
        <p className="mt-4 text-lg">If <span className="text-gold">{state.sent}</span> has an account, a reset link is on its way.</p>
        <p className="mt-3 text-sm text-ivory/65">The link works once and expires after an hour. Check spam if it doesn&rsquo;t arrive.</p>
        <Link href="/sign-in" className="btn-line mt-8 inline-flex">Back to sign in</Link>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-7" noValidate>
      <label className="block" htmlFor="a-email">
        <span className={tag}>EMAIL</span>
        <input id="a-email" name="email" type="email" inputMode="email" autoComplete="email" required spellCheck={false}
          defaultValue={state?.values?.email} aria-invalid={state?.field === "email"} className={fieldBox} placeholder="you@example.com" />
      </label>
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className="btn-gold w-full disabled:opacity-60">{pending ? "Sending…" : "Send reset link"}</button>
      <p className="text-center text-sm text-ivory/65"><Link href="/sign-in" className="lnk hit text-ivory">Back to sign in</Link></p>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(setNewPassword, null);
  return (
    <form action={action} className="grid gap-7" noValidate>
      <div>
        <PasswordField id="a-password" autoComplete="new-password" invalid={state?.field === "password"} />
        <p className="mt-2 text-xs text-ivory/50">At least 8 characters.</p>
      </div>
      <label className="block" htmlFor="a-confirm">
        <span className={tag}>TYPE IT AGAIN</span>
        <input id="a-confirm" name="confirm" type="password" autoComplete="new-password" required aria-invalid={state?.field === "confirm"} className={fieldBox} />
      </label>
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className="btn-gold w-full disabled:opacity-60">{pending ? "Saving…" : "Save new password"}</button>
    </form>
  );
}
