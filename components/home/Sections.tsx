import { Picture } from "@/components/editorial/Picture";
import { CHEF_PHOTO, CITY_PHOTOS } from "@/lib/photos";
import { CitySwitcher } from "@/components/home/CitySwitcher";
import { whatsappLink } from "@/components/home/Hero";
import { MenuCardView } from "@/components/home/MenuCardView";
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
  const cities = branches.map((b) => ({
    slug: b.slug, city: b.city, mood: MOODS[b.slug], photo: CITY_PHOTOS[b.slug],
    address: `${b.street}, ${b.area.replace(`, ${b.city}`, "")}`, whatsapp: whatsappLink(b),
    directions: b.maps_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`AURÉLLE ${b.street}, ${b.area}`)}`,
  }));
  return (
    <section id="cities" className="scroll-mt-6 pt-20 md:pt-[120px]">
      <div className="wrap grid items-end gap-7 md:grid-cols-12 md:gap-6">
        <h2 className={`${h2} text-[40px] leading-none md:col-span-7 md:text-[72px]`}>Three rooms, <em>one</em> kitchen.</h2>
        <p className="text-taupe md:col-span-4 md:col-start-9">Each AURÉLLE is shaped by its city. The menu travels with us.</p>
      </div>
      <CitySwitcher cities={cities} hours={hours} />
    </section>
  );
}

// Short menu lines for the homepage list; the full descriptions live on the menu page.
const SHORT: Record<string, { name?: string; note: string }> = {
  "truffle-cream-soup": { note: "Wild mushroom, parmesan crisp" },
  "suya-beef-carpaccio": { note: "Yaji spice, pickled shallot" },
  "aurelle-signature-jollof": { name: "Signature Jollof", note: "Wood smoked, grilled chicken" },
  "grilled-tiger-prawns": { note: "Garlic butter, charred lime" },
  "grilled-ribeye-steak": { name: "Aged Ribeye", note: "Bone marrow butter, peppercorn jus" },
  "chocolate-fondant": { note: "Molten centre, vanilla cream" },
};
export const HOME_DISH_SLUGS = Object.keys(SHORT);

export function MenuCard({ dishes, total }: { dishes: MenuItem[]; total: number }) {
  return <MenuCardView total={total} dishes={dishes.map((d) => ({
    id: d.id, name: SHORT[d.slug]?.name ?? d.name, note: d.is_available ? SHORT[d.slug]?.note ?? d.description : "Unavailable today",
    price: formatNaira(d.price_kobo), available: d.is_available, photo: d.image_path, alt: d.image_alt ?? d.name,
  }))} first={Math.max(0, dishes.findIndex((d) => d.slug === "aurelle-signature-jollof"))} />;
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
