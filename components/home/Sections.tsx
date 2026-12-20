import Link from "next/link";
import { Picture } from "@/components/editorial/Picture";
import { SectionLabel } from "@/components/editorial/SectionLabel";
import { formatNaira } from "@/lib/money";
import type { MenuItem } from "@/lib/data/public";

const h2 = "text-balance font-display font-light";

export function House() {
  return (
    <section id="story" className="py-[88px] md:pb-40 md:pt-[170px]">
      <div className="wrap grid items-start gap-8 md:grid-cols-12 md:gap-6">
        <div className="relative md:col-span-5">
          <div className="zoom-wrap"><Picture alt="The AURÉLLE dining room" label="Dining room" className="aspect-[3/4]" sizes="(min-width: 860px) 40vw, 100vw" /></div>
          <div className="zoom-wrap absolute -bottom-[88px] -right-24 hidden w-[58%] outline outline-[14px] outline-midnight md:block">
            <Picture alt="A chef plating a dish" label="Plating" className="aspect-square bg-[#201914]" sizes="25vw" />
          </div>
        </div>
        <div className="md:col-span-6 md:col-start-7 md:pt-10">
          <SectionLabel no="I">The House</SectionLabel>
          <h2 className={`${h2} mt-7 text-[40px] leading-[1.04] md:text-[66px]`}>Lagos at the table, the world on the plate.</h2>
          <p className="mt-7 max-w-[420px] text-[17px] text-ivory/80">Contemporary international cooking, shaped by the flavours of home.</p>
          <Link href="/#story" className="lnk eyebrow mt-9 inline-block pb-1.5">Our Story</Link>
        </div>
      </div>
    </section>
  );
}

const FALLBACK_SIGNATURE = [
  { name: "Tiger Prawns", price: 1800000, desc: "Garlic butter, charred lime." },
  { name: "Signature Jollof", price: 1500000, desc: "Wood smoked, sweet plantain." },
  { name: "Aged Ribeye", price: 3200000, desc: "Bone marrow butter, peppercorn jus." },
];
const SHORT_NAMES: Record<string, { name: string; desc: string }> = {
  "grilled-tiger-prawns": { name: "Tiger Prawns", desc: "Garlic butter, charred lime." },
  "aurelle-signature-jollof": { name: "Signature Jollof", desc: "Wood smoked, sweet plantain." },
  "grilled-ribeye-steak": { name: "Aged Ribeye", desc: "Bone marrow butter, peppercorn jus." },
};

export function Signature({ dishes }: { dishes: MenuItem[] }) {
  const cards = dishes.length
    ? dishes.map((d) => ({ name: SHORT_NAMES[d.slug]?.name ?? d.name, price: d.price_kobo, desc: SHORT_NAMES[d.slug]?.desc ?? d.description, image: d.image_path, alt: d.image_alt ?? d.name }))
    : FALLBACK_SIGNATURE.map((d) => ({ ...d, image: null, alt: d.name }));
  const offsets = ["", "md:mt-[120px]", "md:mt-10"];
  return (
    <section id="signature" className="bg-ivory py-[88px] text-brown md:py-40">
      <div className="wrap">
        <div className="text-center">
          <SectionLabel no="II" tone="brown" center>Signature</SectionLabel>
          <h2 className={`${h2} mt-6 text-[40px] leading-[0.98] text-midnight md:text-[84px]`}>The plates we are <em>known</em> for.</h2>
        </div>
        <div className="no-scrollbar -mr-[22px] mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto pr-[22px] md:mr-0 md:mt-24 md:grid md:grid-cols-3 md:items-start md:gap-6 md:overflow-visible md:pr-0">
          {cards.map((c, i) => (
            <Link key={c.name} href="/menu" className={`zoom-wrap-parent block w-[76%] flex-none snap-start md:w-auto ${offsets[i] ?? ""}`}>
              <div className="zoom-wrap"><Picture src={c.image} alt={c.alt} label={c.name} tone="light" className="aspect-[3/4]" sizes="(min-width: 860px) 30vw, 76vw" /></div>
              <div className="mt-5 flex items-baseline justify-between gap-3">
                <span className="font-display text-[28px] text-midnight">{c.name}</span>
                <span className="text-sm font-medium tabular-nums">{formatNaira(c.price)}</span>
              </div>
              <p className="mt-1 text-sm">{c.desc}</p>
            </Link>
          ))}
        </div>
        <div className="mt-20 text-center">
          <Link href="/menu" className="btn-line min-h-14 px-11 text-midnight">View the Full Menu</Link>
        </div>
      </div>
    </section>
  );
}

export function Philosophy() {
  const pillars = [
    ["01", "Sourced close", "From Nigerian markets each morning."],
    ["02", "Cooked with craft", "Classical technique, familiar flavour."],
    ["03", "Served with care", "Hospitality that remembers you."],
  ];
  return (
    <section className="py-[88px] md:py-[170px]">
      <div className="wrap">
        <div className="grid items-center gap-8 md:grid-cols-12 md:gap-6">
          <div className="md:col-span-7">
            <div aria-hidden className="h-[72px] font-display text-[160px] leading-[0.6] text-gold">“</div>
            <p className={`${h2} text-[32px] italic leading-[1.1] md:text-[60px]`}>We cook with restraint, so the ingredient speaks first.</p>
            <div className="eyebrow mt-10 flex items-center gap-[18px]"><span aria-hidden className="h-px w-6 bg-gold" />Tobi Adeyemi, Executive Chef</div>
          </div>
          <div className="zoom-wrap md:col-span-4 md:col-start-9">
            <Picture alt="Executive chef Tobi Adeyemi" label="Chef portrait" className="aspect-[4/5]" sizes="(min-width: 860px) 30vw, 100vw" />
          </div>
        </div>
        <div className="mt-16 grid gap-8 md:mt-[110px] md:grid-cols-3 md:gap-6">
          {pillars.map(([n, t, d]) => (
            <div key={n} className="border-t border-gold/45 pt-6">
              <div className="eyebrow text-gold">{n}</div>
              <div className="mt-3 font-display text-[30px]">{t}</div>
              <p className="mt-1.5 text-taupe">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PrivateDining() {
  return (
    <section id="private" className="relative md:flex md:min-h-[860px] md:items-center">
      <Picture alt="The AURÉLLE private dining room" label="Private dining room" labelPosition="top-left" tone="dark"
        className="h-[380px] bg-[#1c1612] md:!absolute md:inset-0 md:h-auto" />
      <div className="relative w-full md:wrap">
        <div className="grid md:grid-cols-12 md:gap-6">
          <div className="bg-ivory px-[22px] py-14 text-brown md:col-span-6 md:col-start-7 md:px-[68px] md:py-[76px]">
            <SectionLabel no="IV" tone="brown">Private Dining</SectionLabel>
            <h2 className={`${h2} mt-[22px] text-[40px] leading-[1.02] text-midnight md:text-[58px]`}>A room of your own.</h2>
            <p className="mt-5 max-w-[400px]">Up to fourteen guests, a team and menu of your own.</p>
            <dl className="mt-7 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 border-y border-brown/20 py-[18px] text-sm">
              <dt className="pt-0.5 text-[10px] tracking-[0.3em]">GUESTS</dt><dd>Up to 14</dd>
              <dt className="pt-0.5 text-[10px] tracking-[0.3em]">DEPOSIT</dt><dd>Refundable, paid online</dd>
            </dl>
            <div className="mt-8 flex flex-wrap items-center gap-[26px]">
              <Link href="/reservations?experience=private-dining" className="inline-flex min-h-14 items-center bg-midnight px-8 text-[11px] uppercase tracking-[0.26em] text-ivory transition-colors hover:bg-brown">Book Private Dining</Link>
              <Link href="/contact" className="lnk eyebrow pb-1.5 text-midnight">Enquire</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
