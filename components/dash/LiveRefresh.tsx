"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";

// Keeps a staff screen current. Supabase Realtime pushes changes the moment a
// guest books or orders (RLS still decides what this person is sent). A slow
// poll and a refresh on returning to the tab cover a dropped connection.
export function LiveRefresh({ tables, pollSeconds = 30 }: { tables: string[]; pollSeconds?: number }) {
  const router = useRouter();
  const [live, setLive] = useState<"connecting" | "live" | "offline">("connecting");
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const key = tables.join(",");

  useEffect(() => {
    // Several changes in a burst become one refresh.
    const refresh = () => {
      if (pending.current) return;
      pending.current = setTimeout(() => { pending.current = null; router.refresh(); }, 400);
    };

    let channel: ReturnType<ReturnType<typeof supabaseBrowser>["channel"]> | null = null;
    try {
      const db = supabaseBrowser();
      channel = db.channel(`staff-${key}`);
      for (const table of key.split(",")) {
        channel.on("postgres_changes", { event: "*", schema: "public", table }, refresh);
      }
      channel.subscribe((status: string) => setLive(status === "SUBSCRIBED" ? "live" : status === "CHANNEL_ERROR" || status === "TIMED_OUT" ? "offline" : "connecting"));
    } catch {
      setLive("offline");
    }

    const timer = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, pollSeconds * 1000);
    const onVisible = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      if (pending.current) clearTimeout(pending.current);
      if (channel) void supabaseBrowser().removeChannel(channel);
    };
  }, [router, key, pollSeconds]);

  return (
    <span className="inline-flex items-center gap-2 text-[11px] text-ivory/55" aria-live="polite">
      <span className={live === "live" ? "h-1.5 w-1.5 rounded-full bg-gold" : "h-1.5 w-1.5 rounded-full border border-ivory/40"} aria-hidden />
      {live === "live" ? "Live" : live === "offline" ? `Updates every ${pollSeconds}s` : "Connecting…"}
    </span>
  );
}
