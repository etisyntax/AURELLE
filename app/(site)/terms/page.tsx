import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { getBookingSettings } from "@/lib/data/public";
import { formatNaira } from "@/lib/money";

export const metadata: Metadata = {
  title: "Terms",
  description: "The terms for booking a table, paying a deposit and ordering from AURÉLLE in Lagos, Abuja and Port Harcourt.",
};

export const revalidate = 3600;

export default async function TermsPage() {
  const s = await getBookingSettings();
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of booking and ordering"
      updated="25 December 2026"
      intro={<p>These terms apply when you book a table, pay a deposit or order food from AURÉLLE through this website. They&rsquo;re written to be read. If anything is unclear, <Link href="/contact">ask us</Link>.</p>}
      sections={[
        {
          id: "bookings", title: "Booking a table",
          body: (
            <ul>
              <li>A booking request is held once you see your booking reference. The restaurant confirms it, usually within a few hours.</li>
              <li>We hold your table for 15 minutes after the booking time. If you&rsquo;re running late, call or WhatsApp the restaurant and we&rsquo;ll do our best.</li>
              <li>Tables are usually yours for two hours. For longer, add a note when you book.</li>
              <li>Online bookings are for up to {s.max_party} guests. For larger groups, <Link href="/experiences#enquire">send an enquiry</Link>.</li>
            </ul>
          ),
        },
        {
          id: "deposits", title: "Deposits",
          body: (
            <ul>
              <li>Tables of {s.large_party} or more pay a deposit of {formatNaira(s.deposit_large_kobo)}, and private dining a deposit of {formatNaira(s.deposit_private_kobo)}.</li>
              <li>The deposit comes off your bill on the night.</li>
              <li>Cancel at least 24 hours before your booking and we refund it in full, usually within 5 working days.</li>
              <li>If you cancel later than that, or don&rsquo;t arrive, we keep the deposit to cover the table and the food we prepared.</li>
            </ul>
          ),
        },
        {
          id: "cancelling", title: "Changing or cancelling a booking",
          body: <p>You can cancel from your account up to 2 hours before your table. After that, please call the restaurant. If we ever have to cancel your booking, we&rsquo;ll contact you as early as we can and refund any deposit in full.</p>,
        },
        {
          id: "orders", title: "Ordering for delivery or pickup",
          body: (
            <ul>
              <li>Prices are in naira and include everything except the delivery fee, which is shown before you order.</li>
              <li>You pay on delivery or when you collect, unless you choose to pay online.</li>
              <li>Delivery and ready times are estimates. Traffic and busy evenings can add time, and your tracking link shows progress.</li>
              <li>You can cancel from your account until the kitchen accepts your order. After that, call the restaurant.</li>
              <li>If a dish sells out after you order, we&rsquo;ll call you to offer a swap or remove it from your bill.</li>
              <li>We sell alcohol only to guests aged 18 or over and may ask for ID on delivery.</li>
            </ul>
          ),
        },
        {
          id: "allergies", title: "Allergies and dietary needs",
          body: <p>Tell us about any allergy when you book or order, and remind your server. Our kitchens handle nuts, shellfish, gluten, dairy and other allergens, so we can&rsquo;t promise any dish is completely free of them.</p>,
        },
        {
          id: "accounts", title: "Your account",
          body: <p>Keep your password to yourself. We may close an account used for fake bookings or orders. You can ask us to delete your account at any time; see the <Link href="/privacy#rights">privacy notice</Link>.</p>,
        },
        {
          id: "liability", title: "If something goes wrong",
          body: <p>If we get your booking or order wrong, tell us straight away and we&rsquo;ll put it right, or refund what you paid for the part that went wrong. We aren&rsquo;t responsible for delays caused by things outside our control, such as severe weather or road closures. Nothing in these terms limits your rights under Nigerian consumer protection law.</p>,
        },
        {
          id: "law", title: "The law that applies",
          body: <p>These terms are governed by the laws of the Federal Republic of Nigeria. We may update them; the version on this page on the day you book or order is the one that applies.</p>,
        },
      ]}
    />
  );
}
