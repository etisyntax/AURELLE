"use client";

import { Suspense, type ComponentProps } from "react";
import { useSearchParams } from "next/navigation";
import { ReservationFlow } from "./ReservationFlow";

type Props = Omit<ComponentProps<typeof ReservationFlow>, "initial">;

function WithParams(props: Props) {
  const sp = useSearchParams();
  const get = (k: string) => sp.get(k) ?? undefined;
  return <ReservationFlow {...props} initial={{ branch: get("branch"), date: get("date"), time: get("time"), guests: get("guests"), experience: get("experience") }} />;
}

// The page itself is cached and served from the nearest edge. The choices passed
// in the link (?branch=&date=&time=&guests=) are read here, in the browser.
export function ReservationFromUrl(props: Props) {
  return (
    <Suspense fallback={<ReservationFlow {...props} initial={{}} />}>
      <WithParams {...props} />
    </Suspense>
  );
}
