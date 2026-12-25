"use client";

import { useEffect } from "react";

type Details = { name: string; email: string; phone: string };

// Fills empty name, email and phone boxes for a signed-in guest. Anything the
// guest has already typed is left alone.
export function usePrefill<T extends Details>(setForm: (fn: (f: T) => T) => void) {
  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.status === 200 ? (r.json() as Promise<Details>) : null))
      .then((me) => {
        if (!alive || !me) return;
        setForm((f) => ({ ...f, name: f.name || me.name, email: f.email || me.email, phone: f.phone || me.phone }));
      })
      .catch(() => { /* not signed in or offline */ });
    return () => { alive = false; };
  }, [setForm]);
}
