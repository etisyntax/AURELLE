"use client";

import { Suspense, type ComponentProps } from "react";
import { useSearchParams } from "next/navigation";
import { OrderFlow } from "./OrderFlow";

type Props = Omit<ComponentProps<typeof OrderFlow>, "initialBranch">;

function WithParams(props: Props) {
  const branch = useSearchParams().get("branch") ?? undefined;
  return <OrderFlow {...props} initialBranch={branch} />;
}

// Lets the order page stay cached while still honouring ?branch= in links.
export function OrderFromUrl(props: Props) {
  return (
    <Suspense fallback={<OrderFlow {...props} />}>
      <WithParams {...props} />
    </Suspense>
  );
}
