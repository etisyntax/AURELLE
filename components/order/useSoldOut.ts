"use client";

import { useEffect, useState } from "react";

// Dishes a kitchen has sold out today. Fetched from a small cached endpoint so
// the order page stays light, and checked again every minute and whenever the
// guest comes back to the tab.
export function useSoldOut(branchSlug: string) {
  const [ids, setIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!branchSlug) return;
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/sold-out?branch=${encodeURIComponent(branchSlug)}`);
        if (!res.ok) return;
        const { ids: list } = (await res.json()) as { ids: string[] };
        if (alive) setIds(new Set(list));
      } catch { /* offline: checkout still refuses a sold-out dish */ }
    };
    void load();
    const timer = setInterval(load, 60_000);
    const onVisible = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { alive = false; clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [branchSlug]);

  return ids;
}
