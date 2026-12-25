import type { Metadata } from "next";
import Link from "next/link";
import { clsx } from "clsx";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Picture } from "@/components/editorial/Picture";
import { EXPERIENCE_PHOTOS } from "@/lib/photos";
import { EnquiryForm } from "@/components/contact/EnquiryForm";
import { getBookingSettings, getBranches } from "@/lib/data/public";
import { formatNaira } from "@/lib/money";

export const metadata: Metadata = {
  title: "Experiences and Private Dining",
  description: "Everyday fine dining, romantic dinners, private rooms, corporate hosting and celebrations at AURÉLLE in Lagos, Abuja and Port Harcourt.",
};

export const revalidate = 300;

const tag = "text-[10px] tracking-[0.3em] text-gold";

// Private room sizes per city, shown in the Private Dining section.
const ROOMS: Record<string, { seats: string; note: string }> = {
  lagos: { seats: "Up to 14 seated", note: "Lagoon-facing room with its own bar" },
  abuja: { seats: "Up to 12 seated", note: "Quiet room off the main floor" },
  "port-harcourt": { seats: "Up to 10 seated", note: "Wine-lined room by the kitchen pass" },
};

export default async function ExperiencesPage() {
  const [branches, settings] = await Promise.all([getBranches(), getBookingSettings()]);

  const sections = [
    {
      id: "everyday-fine-dining", kicker: "Lunch and dinner", title: "Everyday fine dining",
      body: "A table without ceremony. Order from the full menu, take your time, and let the room look after you. Most guests book a day or two ahead; walk-ins are welcome when there's space.",
      good: "Good for: lunch with a friend, a long dinner, a first visit",
      facts: [`1 to ${settings.max_party} guests online`, "No deposit under " + settings.large_party + " guests"],
      cta: { label: "Book a table", href: "/reservations" }, photo: "Dining room at dinner",
    },
    {
      id: "romantic-dining", kicker: "For two", title: "Romantic dining",
      body: "We seat couples in the quieter corners, keep the light low and pace the courses around conversation, not the kitchen's clock. Tell us if it's a proposal and we'll plan it with you quietly.",
      good: "Good for: date nights, anniversaries, a proposal",
      facts: ["Corner tables held for two", "Add a note when you book"],
      cta: { label: "Book for two", href: "/reservations?guests=2&experience=romantic-dining" }, photo: "Two wine glasses by candlelight",
    },
    {
      id: "private-dining", kicker: "Private rooms", title: "Private dining",
      body: "A room with a door that closes, your own service team, and a menu planned with the chef. We'll set the table the way you want it, from place cards to a printed menu with your name on it.",
      good: "Good for: family occasions, board dinners, client entertaining",
      facts: [`Refundable deposit of ${formatNaira(settings.deposit_private_kobo)}`, "Set menus from three to seven courses"],
      cta: { label: "Book private dining", href: "/reservations?experience=private-dining" }, photo: "Long private table set by candlelight",
      rooms: true,
    },
    {
      id: "corporate-dining", kicker: "Meetings and hosting", title: "Corporate dining",
      body: "Business lunches that finish on time, client dinners that feel effortless, and quarterly team nights. We can invoice your company, hold a standing table, and keep the bill discreet.",
      good: "Good for: client dinners, team celebrations, launches",
      facts: ["Company invoicing", "Full-venue hire on request"],
      cta: { label: "Plan an event", href: "/experiences?topic=corporate#enquire" }, photo: "Long table set for a business dinner",
    },
    {
      id: "celebrations", kicker: "Birthdays and anniversaries", title: "Celebrations",
      body: "A dessert brought out at the right moment, a card from the kitchen, the table you asked for. Personal touches, never a show. Tell us who it's for and what they love.",
      good: "Good for: birthdays, anniversaries, graduations",
      facts: [`Groups of ${settings.large_party} or more pay a refundable ${formatNaira(settings.deposit_large_kobo)} deposit`, "Cakes welcome, or ask the pastry team"],
      cta: { label: "Plan a celebration", href: "/reservations?experience=celebrations" }, photo: "Birthday cake with lit candles",
    },
  ];

  return (
    <>
      <SiteHeader active="Experiences" />
      <section className="wrap pb-12 pt-14 md:pb-20 md:pt-20">
        <p className="eyebrow tracking-[0.3em] text-gold">Experiences</p>
        <h1 className="mt-4 font-display text-[52px] font-light leading-[0.95] md:text-[96px]">Every kind of <em>evening</em>.</h1>
        <nav aria-label="Experiences" className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm">
          {sections.map((s) => <a key={s.id} href={`#${s.id}`} className="lnk hit text-ivory/80">{s.title}</a>)}
        </nav>
      </section>

      <main className="pb-32 md:pb-40">
        {sections.map((s, i) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-6 border-t border-ivory/12 py-16 md:py-24">
            <div className="wrap grid items-center gap-10 md:grid-cols-12 md:gap-6">
              <Picture src={EXPERIENCE_PHOTOS[s.id]} alt={s.photo} label={s.photo} sizes="(min-width: 860px) 45vw, 100vw"
                className={clsx("aspect-[4/3] md:col-span-6", i % 2 === 1 && "md:order-2 md:col-start-7")} />
              <div className={clsx("md:col-span-5", i % 2 === 1 ? "md:order-1 md:col-start-1" : "md:col-start-8")}>
                <p className={tag}>{s.kicker.toUpperCase()}</p>
                <h2 id={`${s.id}-h`} className="mt-4 font-display text-[40px] font-light leading-none md:text-[56px]">{s.title}</h2>
                <p className="mt-6 text-ivory/80">{s.body}</p>
                <p className="mt-5 text-sm text-taupe">{s.good}</p>
                <ul className="mt-6 space-y-1.5 border-t border-ivory/12 pt-5 text-sm">
                  {s.facts.map((f) => <li key={f} className="text-ivory/75">{f}</li>)}
                </ul>
                {s.rooms && (
                  <dl className="mt-6 grid gap-4 border-t border-ivory/12 pt-5 text-sm sm:grid-cols-3">
                    {branches.map((b) => (
                      <div key={b.slug}>
                        <dt className="font-display text-[22px] leading-none">{b.city}</dt>
                        <dd className="mt-1.5 text-ivory/80">{ROOMS[b.slug]?.seats ?? "Private room"}</dd>
                        <dd className="text-xs text-taupe">{ROOMS[b.slug]?.note}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <div className="mt-8 flex flex-wrap items-center gap-6">
                  <Link href={s.cta.href} className="btn-gold min-h-[52px] px-[26px]">{s.cta.label}</Link>
                  {s.id !== "corporate-dining" && (
                    <Link href={`/experiences?topic=${s.id === "private-dining" ? "private-dining" : s.id === "celebrations" ? "celebration" : "general"}#enquire`} className="lnk hit text-sm text-ivory/75">Ask a question</Link>
                  )}
                </div>
              </div>
            </div>
          </section>
        ))}

        <section id="enquire" aria-labelledby="enquire-h" className="scroll-mt-6 border-t border-ivory/12 pt-16 md:pt-24">
          <div className="wrap grid gap-12 md:grid-cols-12 md:gap-6">
            <div className="md:col-span-4">
              <p className={tag}>EVENTS AND LARGER GROUPS</p>
              <h2 id="enquire-h" className="mt-4 font-display text-[40px] font-light leading-none md:text-[56px]">Plan it with us.</h2>
              <p className="mt-6 text-sm text-taupe">For more than {settings.max_party} guests, full-venue hire or anything you can&rsquo;t book online, tell us the date and the group size. We reply within a day with menus and a quote.</p>
            </div>
            <div className="md:col-span-7 md:col-start-6">
              <EnquiryForm branches={branches.map((b) => ({ slug: b.slug, city: b.city }))} heading={false} defaultTopic="private-dining" />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
