import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { EnquiryForm } from "@/components/contact/EnquiryForm";
import { getBranches, getOpeningHours } from "@/lib/data/public";
import type { HoursRow } from "@/lib/hours";

export const metadata: Metadata = {
  title: "Contact",
  description: "Call, WhatsApp or message AURÉLLE in Lagos, Abuja and Port Harcourt. Opening hours, addresses and directions for each restaurant.",
};

export const revalidate = 300;

const tag = "text-[10px] tracking-[0.3em] text-gold";

function hoursLine(hours: HoursRow[], d: number) {
  const r = hours.find((h) => h.weekday === d);
  return !r || r.is_closed || !r.opens_at || !r.closes_at ? "Closed" : `${r.opens_at.slice(0, 5)} to ${r.closes_at.slice(0, 5)}`;
}

export default async function ContactPage() {
  const [branches, hours] = await Promise.all([getBranches(), getOpeningHours()]);

  return (
    <>
      <SiteHeader active="Contact" />
      <section className="wrap pb-12 pt-14 md:pb-16 md:pt-20">
        <p className="eyebrow tracking-[0.3em] text-gold">Contact</p>
        <h1 className="mt-4 font-display text-[52px] font-light leading-[0.95] md:text-[96px]">Talk to <em>us</em>.</h1>
        <p className="mt-6 max-w-[520px] text-taupe">For a table tonight, calling or WhatsApp is fastest. For events, press or anything else, send a message and the right team will reply within a day.</p>
      </section>

      <main className="wrap pb-32 md:pb-40">
        {/* The three restaurants */}
        <div className="grid border-y border-ivory/12 md:grid-cols-3">
          {branches.map((b, i) => {
            const digits = b.phone.replace(/\D/g, "");
            const wa = `https://wa.me/${digits}?text=${encodeURIComponent(`Hello AURÉLLE ${b.city}, I have a question.`)}`;
            const directions = b.maps_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`AURÉLLE ${b.street}, ${b.area}`)}`;
            return (
              <section key={b.slug} aria-labelledby={`c-${b.slug}`} className={`py-10 md:px-8 ${i > 0 ? "border-t border-ivory/12 md:border-l md:border-t-0" : "md:pl-0"} ${i === branches.length - 1 ? "md:pr-0" : ""}`}>
                <h2 id={`c-${b.slug}`} className="font-display text-[40px] font-light leading-none">{b.city}</h2>
                <p className="mt-4 text-sm leading-relaxed text-taupe">{b.street}<br />{b.area}</p>
                <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="lnk mt-4 inline-block tabular-nums">{b.phone}</a>
                <dl className="mt-6 space-y-1.5 text-sm">
                  <div className="flex justify-between gap-4"><dt className="text-ivory/80">Mon to Thu</dt><dd className="tabular-nums text-taupe">{hoursLine(hours, 1)}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-ivory/80">Fri and Sat</dt><dd className="tabular-nums text-taupe">{hoursLine(hours, 5)}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-ivory/80">Sunday</dt><dd className="tabular-nums text-taupe">{hoursLine(hours, 0)}</dd></div>
                </dl>
                <div className="eyebrow mt-6 flex flex-wrap gap-x-5 gap-y-1 text-[11px] tracking-[0.2em]">
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="lnk inline-flex min-h-11 items-center">WhatsApp</a>
                  <a href={directions} target="_blank" rel="noopener noreferrer" className="lnk inline-flex min-h-11 items-center">Directions</a>
                  <a href={`/reservations?branch=${b.slug}`} className="lnk inline-flex min-h-11 items-center">Book</a>
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-20 grid gap-14 md:mt-28 md:grid-cols-12 md:gap-6">
          <div className="md:col-span-4">
            <p className={tag}>WHO TO ASK</p>
            <dl className="mt-6 space-y-6 text-sm">
              <div><dt className="text-ivory">Tables and same-day changes</dt><dd className="mt-1 text-taupe">Call or WhatsApp the restaurant. They see bookings live.</dd></div>
              <div><dt className="text-ivory">Private dining and events</dt><dd className="mt-1 text-taupe">Use the form with a date and guest count, and we&rsquo;ll send menus and a quote.</dd></div>
              <div><dt className="text-ivory">An order you&rsquo;ve placed</dt><dd className="mt-1 text-taupe">Your tracking link shows where it is. For anything else, call the kitchen that&rsquo;s cooking it.</dd></div>
              <div><dt className="text-ivory">Press and partnerships</dt><dd className="mt-1 text-taupe">Choose Press in the form.</dd></div>
            </dl>
          </div>
          <div className="md:col-span-7 md:col-start-6">
            <EnquiryForm branches={branches.map((b) => ({ slug: b.slug, city: b.city }))} />
          </div>
        </div>
      </main>
    </>
  );
}
