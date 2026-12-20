"use client";

import { useActionState } from "react";
import { subscribe, type NewsletterState } from "@/app/actions/newsletter";

// The button locks while the request runs, so a double tap can't send twice.
export function NewsletterForm() {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(subscribe, { status: "idle" });
  const done = state.status === "done";
  return (
    <form action={action} noValidate>
      <label htmlFor="nl-email" className="eyebrow text-[10px] text-gold">The AURÉLLE Letter</label>
      <div className="mt-2 flex border-b border-ivory/35">
        <input
          id="nl-email" name="email" type="email" required autoComplete="email" placeholder="Your email address" disabled={done}
          aria-invalid={state.status === "error"} aria-describedby="nl-msg"
          className="min-w-0 flex-1 bg-transparent py-3.5 text-base text-ivory placeholder:text-ivory/45 focus:outline-none"
        />
        <button type="submit" disabled={pending || done} className="lnk eyebrow min-h-12 pl-4 text-ivory disabled:opacity-60">
          {done ? "Subscribed" : pending ? "Sending" : "Subscribe"}
        </button>
      </div>
      <p id="nl-msg" aria-live="polite" className="mt-2 min-h-5 text-xs text-taupe">
        {state.status === "error" ? state.message : done ? "You're on the list. Welcome." : ""}
      </p>
    </form>
  );
}
