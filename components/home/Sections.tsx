import Link from "next/link";
import { Picture } from "@/components/editorial/Picture";
import { CHEF_PHOTO, CITY_PHOTOS } from "@/lib/photos";
import { BranchStatus } from "@/components/home/OpenStatus";
import { whatsappLink } from "@/components/home/Hero";
import { formatNaira } from "@/lib/money";
import type { Branch, MenuItem } from "@/lib/data/public";
import type { HoursRow } from "@/lib/hours";

const h2 = "text-balance font-display font-light";

// A line on each room's character. Keyed by branch slug; a new branch simply shows none.
const MOODS: Record<string, string> = {
  lagos: "Lagoon light and a long bar",
  abuja: "Quiet tables, low lamps",
  "port-harcourt": "A garden courtyard",
};

export function Cities({ branches, hours }: { branches: Branch[]; hours: HoursRow[] }) {
  return (
    <section id="cities" className="scroll-mt-6 py-20 md:py-[140px]">
      <div className="wrap">
        <div className="grid items-end gap-7 md:grid-cols-12 md:gap-6">
          <h2 className={`${h2} text-[40px] leading-none md:col-span-7 md:text-[72px]`}>Three rooms, <em>one</em> kitchen.</h2>
          <p className="text-taupe md:col-span-4 md:col-start-9">Each AURÉLLE is shaped by its city. The menu travels with us.</p>
        </div>
        <div className="no-scrollbar -mr-5 mt-12 flex snap-x snap-mandatory gap-3.5 overflow-x-auto pr-5 md:mr-0 md:mt-16 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:pr-0">
          {branches.map((b) => {
            const directions = b.maps_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`AURÉLLE ${b.street}, ${b.area}`)}`;
            return (
              <article key={b.slug} className="w-[82%] flex-none snap-start md:w-auto">
                <div className="zoom-wrap relative aspect-[4/5] md:aspect-[3/4]">
                  <Picture src={CITY_PHOTOS[b.slug]} alt={`The AURÉLLE ${b.city} dining room`} label="Room photo" labelPosition="top-left" className="!absolute inset-0 bg-[#1b1511]" sizes="(min-width: 860px) 30vw, 82vw" />
                  <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(16,16,16,0)_45%,rgba(16,16,16,0.88)_100%)]" />
                  <div className="absolute inset-x-6 bottom-[22px]">
                    {MOODS[b.slug] && <p className="text-xs text-ivory/75">{MOODS[b.slug]}</p>}
                    <h3 className="mt-1.5 font-display text-5xl font-light leading-none">{b.city}</h3>
                  </div>
                </div>
                <div className="border-b border-ivory/12 py-[18px]">
                  <p className="text-sm text-taupe">{b.street}, {b.area.replace(`, ${b.city}`, "")}</p>
                  <div className="mt-1.5"><BranchStatus hours={hours} /></div>
                </div>
                <div className="eyebrow flex flex-wrap gap-x-[22px] gap-y-1 pt-3 text-[11px] tracking-[0.22em]">
                  <Link href={`/reservations?branch=${b.slug}`} className="lnk inline-flex min-h-11 items-center">Book</Link>
                  <a href={whatsappLink(b)} target="_blank" rel="noopener noreferrer" className="lnk inline-flex min-h-11 items-center">WhatsApp</a>
                  <a href={directions} target="_blank" rel="noopener noreferrer" className="lnk inline-flex min-h-11 items-center">Directions</a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// Short menu lines for the homepage list; the full descriptions live on the menu page.
const SHORT: Record<string, { name?: string; note: string }> = {
  "truffle-cream-soup": { note: "Wild mushroom, parmesan crisp" },
  "suya-beef-carpaccio": { note: "Yaji spice, pickled shallot" },
  "aurelle-signature-jollof": { name: "Signature Jollof", note: "Wood smoked, sweet plantain" },
  "grilled-tiger-prawns": { note: "Garlic butter, charred lime" },
  "grilled-ribeye-steak": { name: "Aged Ribeye", note: "Bone marrow butter, peppercorn jus" },
  "chocolate-fondant": { note: "Molten centre, vanilla cream" },
};
export const HOME_DISH_SLUGS = Object.keys(SHORT);

export function MenuCard({ dishes, total }: { dishes: MenuItem[]; total: number }) {
  const jollof = dishes.find((d) => d.slug === "aurelle-signature-jollof");
  return (
    <section id="menu" className="scroll-mt-6 bg-ivory py-20 text-brown md:py-[140px]">
      <div className="wrap grid items-center gap-12 md:grid-cols-12 md:gap-6">
        <figure className="md:col-span-6">
          <Picture
            src={jollof?.image_path} alt={jollof?.image_alt ?? "AURÉLLE Signature Jollof"} label="Signature Jollof photograph"
            tone="light" className="aspect-[4/5] text-[#6b5a4e]" sizes="(min-width: 860px) 45vw, 100vw"
          />
          <figcaption className="mt-3.5 text-[11px] tracking-[0.14em] text-[#6b5a4e]">
            <span className="text-[#8a6a35]">ABOVE</span>&nbsp;&nbsp;Signature Jollof, smoked over wood
          </figcaption>
        </figure>
        <div className="md:col-span-5 md:col-start-8">
          <p className="eyebrow tracking-[0.3em] text-[#8a6a35]">From the menu</p>
          <h2 className={`${h2} mt-4 text-[40px] leading-none text-midnight md:text-[64px]`}>Tonight, in <em>short</em>.</h2>
          <ul className="mt-11">
            {dishes.map((d) => (
              <li key={d.id} className={`border-t border-brown/[0.14] py-4 ${d.is_available ? "" : "opacity-55"}`}>
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-[22px] text-midnight md:text-[25px]">{SHORT[d.slug]?.name ?? d.name}</span>
                  <span className="dots" aria-hidden />
                  <span className="text-[15px] font-medium tabular-nums">{formatNaira(d.price_kobo)}</span>
                </div>
                <p className="mt-0.5 text-[13px] text-[#6b5a4e]">
                  {d.is_available ? SHORT[d.slug]?.note ?? d.description : "Unavailable today"}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap items-center gap-7">
            <Link href="/menu" className="btn-dark">{total ? `Full menu, ${total} dishes` : "Full menu"}</Link>
            <Link href="/order" className="lnk eyebrow pb-[5px] text-midnight">Order for delivery</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Kitchen() {
  return (
    <section id="story" className="scroll-mt-6 py-20 md:py-[150px]">
      <div className="wrap grid items-center gap-8 md:grid-cols-12 md:gap-6">
        <Picture src={CHEF_PHOTO} alt="A chef finishing a plate by hand" label="Chef portrait" className="aspect-[4/5] md:col-span-4" sizes="(min-width: 860px) 30vw, 100vw" />
        <div className="md:col-span-7 md:col-start-6">
          <p className={`${h2} text-[30px] italic leading-[1.1] md:text-[58px]`}>“We cook with restraint, so the ingredient speaks first.”</p>
          <p className="eyebrow mt-8 tracking-[0.24em]">Tobi Adeyemi <span className="text-taupe">· Executive Chef</span></p>
          <p className="mt-7 max-w-[460px] text-taupe">Produce comes from Nigerian markets each morning. Technique is classical; the flavour is home.</p>
        </div>
      </div>
    </section>
  );
}
