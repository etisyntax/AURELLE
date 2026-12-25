import Link from "next/link";
import { notFound } from "next/navigation";
import { clsx } from "clsx";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatNaira } from "@/lib/money";

// A private page reached only through the link given after ordering.
export const dynamic = "force-dynamic";

type Order = {
  order_no: string; status: "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled";
  fulfilment: "delivery" | "pickup"; payment_status: string; customer_name: string;
  subtotal_kobo: number; delivery_fee_kobo: number; total_kobo: number;
  zone: string | null; eta_minutes: number | null; address_line: string | null;
  branch_city: string; branch_street: string; branch_area: string; branch_phone: string;
  items: { name: string; qty: number; line_total_kobo: number }[];
};

async function load(token: string): Promise<Order | null> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  try {
    const { data, error } = await supabaseAdmin().rpc("get_order_by_token", { p_token: token });
    if (error) throw error;
    return (data as Order | null) ?? null;
  } catch (e) {
    console.error("[track] order", e instanceof Error ? e.message : e);
    return null;
  }
}

export default async function TrackOrder({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const o = await load(token);
  if (!o) notFound();

  const steps = o.fulfilment === "delivery"
    ? [["pending", "Received"], ["confirmed", "Confirmed"], ["preparing", "In the kitchen"], ["ready", "On its way"], ["delivered", "Delivered"]]
    : [["pending", "Received"], ["confirmed", "Confirmed"], ["preparing", "In the kitchen"], ["ready", "Ready to collect"], ["delivered", "Collected"]];
  const at = steps.findIndex(([s]) => s === o.status);
  const cancelled = o.status === "cancelled";
  const wa = `https://wa.me/${o.branch_phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello AURÉLLE ${o.branch_city}, about my order ${o.order_no}.`)}`;

  return (
    <>
      <SiteHeader />
      <main className="wrap max-w-[760px] pb-32 pt-14 md:pt-20">
        <p className="eyebrow tracking-[0.3em] text-gold">Order {o.order_no}</p>
        <h1 className="mt-4 font-display text-[44px] font-light leading-none md:text-[72px]">
          {cancelled ? "Cancelled" : steps[Math.max(0, at)][1]}
        </h1>
        <p className="mt-4 text-taupe">
          {cancelled ? "This order was cancelled. If you have questions, message the branch."
            : o.fulfilment === "delivery" ? `Delivering to ${o.zone ?? "your area"} from ${o.branch_city}${o.eta_minutes ? `, usually about ${o.eta_minutes} minutes once confirmed` : ""}.`
            : `Pickup at ${o.branch_street}, ${o.branch_area}.`}
        </p>

        {!cancelled && (
          <ol className="mt-10 grid grid-cols-5 gap-2" aria-label="Order progress">
            {steps.map(([s, label], i) => (
              <li key={s} aria-current={i === at ? "step" : undefined}>
                <span className={clsx("block h-0.5", i <= at ? "bg-gold" : "bg-ivory/15")} />
                <span className={clsx("mt-2 block text-[11px] leading-tight md:text-xs", i <= at ? "text-ivory" : "text-taupe")}>{label}</span>
              </li>
            ))}
          </ol>
        )}

        <ul className="mt-10 divide-y divide-ivory/10 border-y border-ivory/12">
          {o.items.map((i, k) => (
            <li key={k} className="flex justify-between gap-4 py-3 text-[15px]">
              <span>{i.qty} × {i.name}</span><span className="tabular-nums text-taupe">{formatNaira(i.line_total_kobo)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-taupe">Subtotal</dt><dd className="tabular-nums">{formatNaira(o.subtotal_kobo)}</dd></div>
          {o.fulfilment === "delivery" && <div className="flex justify-between"><dt className="text-taupe">Delivery</dt><dd className="tabular-nums">{formatNaira(o.delivery_fee_kobo)}</dd></div>}
          <div className="flex justify-between text-base"><dt>Total</dt><dd className="font-medium tabular-nums">{formatNaira(o.total_kobo)}</dd></div>
          <div className="flex justify-between"><dt className="text-taupe">Payment</dt><dd>{o.payment_status === "paid" ? "Paid" : o.fulfilment === "delivery" ? "Pay on delivery" : "Pay at pickup"}</dd></div>
        </dl>

        <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-gold min-h-12">Message {o.branch_city}</a>
          <a href={`tel:${o.branch_phone.replace(/\s/g, "")}`} className="lnk eyebrow">Call {o.branch_phone}</a>
          <Link href="/menu" className="lnk eyebrow">Back to the menu</Link>
        </div>
      </main>
    </>
  );
}
