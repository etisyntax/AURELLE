"use client";

import { useEffect, useState } from "react";
import { openStatus, type HoursRow, type OpenStatus as Status } from "@/lib/hours";

// The status depends on the visitor's clock, so it is worked out in the browser
// after the page loads (and every minute after), never baked into the cached page.
function useStatus(hours: HoursRow[]) {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    const tick = () => setStatus(openStatus(hours));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [hours]);
  return status;
}

const Dot = ({ open }: { open: boolean }) => (
  <span aria-hidden className={`h-1.5 w-1.5 flex-none rounded-full ${open ? "bg-gold" : "bg-taupe"}`} />
);

/** The thin line above the header. */
export function StatusStrip({ hours }: { hours: HoursRow[] }) {
  const s = useStatus(hours);
  return (
    <span className="inline-flex min-h-5 items-center gap-2.5" aria-live="polite">
      {s && (
        <>
          <Dot open={s.open} />
          {s.open
            ? <>Open now in Lagos, Abuja and Port Harcourt, until {s.closes}</>
            : <>Closed now. Opens {s.next ?? "soon"}</>}
        </>
      )}
    </span>
  );
}

/** One branch's line under its address. */
export function BranchStatus({ hours }: { hours: HoursRow[] }) {
  const s = useStatus(hours);
  return (
    <span className="flex min-h-6 items-center gap-2 text-sm">
      {s && (
        <>
          <Dot open={s.open} />
          {s.open ? <>Open now · until {s.closes}</> : <>Opens {s.next ?? "soon"}</>}
        </>
      )}
    </span>
  );
}
