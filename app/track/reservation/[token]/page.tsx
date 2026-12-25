import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatNaira } from "@/lib/money";

// A private page reached only through the link given after booking.
// The token is looked up by its hash with the server key; it never touches the browser's database access.
export const dynamic = "force-dynamic";

type Booking = {
  ref_no: string; status: "pending" | "confirmed" | "cancelled" | "completed"; name: string;
  reservation_date: string; slot_time: string; guests: number; experience: string | null;
  branch_city: string; branch_street: string; branch_area: string; branch_phone: string;
  deposit_required: boolean; deposit_amount_kobo: number; deposit_payment_status: string;
};

const STATUS: Record<Booking["status"], { label: string; line: string }> = {
  pending: { label: "Pending confirmation", line: "The team has your request and will confirm it shortly." },
  confirmed: { label: "Confirmed", line: "Your table is ready for you. We look forward to welcoming you." },
  cancelled: { label: "Cancelled", line: "This booking was cancelled. You are welcome to book again." },
  completed: { label: "Completed", line: "Thank you for dining with us." },
};

async function load(token: string): Promise<Booking | null> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  try {
    const { data, error } = await supabaseAdmin().rpc("get_reservation_by_token", { p_token: token });
    if (error) throw error;
    return (data as Booking | null) ?? null;
  } catch (e) {
    console.error("[track] reservation", e instanceof Error ? e.message : e);
    return null;
  }
}

export default async function TrackReservation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await load(token);
  if (!r) notFound();
  const s = STATUS[r.status];
  const date = new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(`${r.reservation_date}T00:00:00Z`));
  const wa = `https://wa.me/${r.branch_phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello AURÉLLE ${r.branch_city}, about my booking ${r.ref_no}.`)}`;

  return (
    <>
      <SiteHeader />
      <main className="wrap max-w-[760px] pb-32 pt-14 md:pt-20">
        <p className="eyebrow tracking-[0.3em] text-gold">Booking {r.ref_no}</p>
        <h1 className="mt-4 font-display text-[44px] font-light leading-none md:text-[72px]">{s.label}</h1>
        <p className="mt-4 text-taupe">{s.line}</p>

        <dl className="mt-10 grid grid-cols-2 gap-y-4 border-y border-ivory/12 py-7 text-[15px]">
          <dt className="text-taupe">Name</dt><dd className="text-right">{r.name}</dd>
          <dt className="text-taupe">Branch</dt><dd className="text-right">{r.branch_city}<br /><span className="text-sm text-taupe">{r.branch_street}, {r.branch_area}</span></dd>
          <dt className="text-taupe">Date</dt><dd className="text-right">{date}</dd>
          <dt className="text-taupe">Time</dt><dd className="text-right tabular-nums">{r.slot_time.slice(0, 5)}</dd>
          <dt className="text-taupe">Guests</dt><dd className="text-right">{r.guests}</dd>
          {r.experience && <><dt className="text-taupe">Experience</dt><dd className="text-right">{r.experience}</dd></>}
          {r.deposit_required && (
            <><dt className="text-taupe">Deposit</dt><dd className="text-right">{formatNaira(r.deposit_amount_kobo)} · {r.deposit_payment_status === "paid" ? "Paid" : "Not paid yet"}</dd></>
          )}
        </dl>

        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-gold min-h-12">Message {r.branch_city}</a>
          <a href={`tel:${r.branch_phone.replace(/\s/g, "")}`} className="lnk eyebrow">Call {r.branch_phone}</a>
          <Link href="/menu" className="lnk eyebrow">See the menu</Link>
        </div>
      </main>
    </>
  );
}
