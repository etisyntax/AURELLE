"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { finishEmailLink } from "@/app/actions/auth";

export function FinishLink({ next }: { next: string }) {
  const started = useRef(false);
  const [failed, setFailed] = useState<"expired" | "other" | null>(null);
  const isReset = next === "/reset-password";

  useEffect(() => {
    if (started.current) return;          // the link works once, so only try once
    started.current = true;

    const hash = new URLSearchParams(window.location.hash.slice(1));
    // Take the sign-in details out of the address bar and history straight away.
    window.history.replaceState(null, "", window.location.pathname + window.location.search);

    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    if (!accessToken || !refreshToken) {
      setFailed(hash.get("error_code") === "otp_expired" ? "expired" : "other");
      return;
    }
    finishEmailLink({ accessToken, refreshToken })
      // A full page load, so every part of the site sees the new sign-in.
      .then((res) => { if (res.ok) window.location.replace(next); else setFailed("other"); })
      .catch(() => setFailed("other"));
  }, [next]);

  if (!failed) {
    return <p role="status" className="text-lg text-ivory/75">One moment…</p>;
  }
  return (
    <div role="alert">
      <h1 className="text-[40px]">{failed === "expired" ? "This link has expired" : "This link didn\u2019t work"}</h1>
      <p className="mt-3 text-sm text-ivory/65">
        {isReset
          ? "Each link works once, and only the newest email counts. Ask for a new one and open it from the latest email."
          : "It may have been used already. If you\u2019ve confirmed your email, just sign in."}
      </p>
      <Link href={isReset ? "/forgot-password" : "/sign-in"} className="btn-gold mt-8 inline-flex">
        {isReset ? "Send a new link" : "Sign in"}
      </Link>
    </div>
  );
}
