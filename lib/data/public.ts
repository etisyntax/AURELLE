import "server-only";
import { supabasePublic } from "@/lib/supabase/public";

// Public content for the website. Every reader returns safe fallbacks if the
// database can't be reached, so a page renders instead of crashing.

export type Branch = {
  slug: string; city: string; street: string; area: string; phone: string;
  map_road: string; map_water: string; maps_url: string | null;
};
export type Review = { author_name: string; body: string };
export type OpeningHours = { weekday: number; opens_at: string | null; closes_at: string | null; is_closed: boolean };
export type MenuItem = {
  id: string; name: string; slug: string; description: string; price_kobo: number;
  image_path: string | null; image_alt: string | null; is_available: boolean;
  is_signature: boolean; dietary: string[]; sort_order: number; category_id: string;
};
export type MenuCategory = { id: string; name: string; slug: string; description: string | null; sort_order: number };

const FALLBACK_BRANCHES: Branch[] = [
  { slug: "lagos", city: "Lagos", street: "14 Adetokunbo Ademola Street", area: "Victoria Island, Lagos", phone: "+234 812 400 7700", map_road: "ADETOKUNBO ADEMOLA ST", map_water: "Lagos Lagoon", maps_url: null },
  { slug: "abuja", city: "Abuja", street: "22 Aminu Kano Crescent", area: "Wuse 2, Abuja", phone: "+234 812 400 7710", map_road: "AMINU KANO CRESCENT", map_water: "Jabi Lake", maps_url: null },
  { slug: "port-harcourt", city: "Port Harcourt", street: "9 Tombia Street", area: "GRA Phase 2, Port Harcourt", phone: "+234 812 400 7720", map_road: "TOMBIA STREET", map_water: "Bonny River", maps_url: null },
];

const FALLBACK_REVIEWS: Review[] = [
  { author_name: "Adaeze O., Ikoyi", body: "The jollof is worth the visit. The service made the evening." },
  { author_name: "Tunde B., Lekki", body: "A client dinner in the private room. Calm, precise, warm." },
  { author_name: "Folake A., Victoria Island", body: "Our anniversary felt personal, never fussy." },
];

const FALLBACK_HOURS: OpeningHours[] = [
  { weekday: 0, opens_at: "13:00", closes_at: "21:00", is_closed: false },
  ...[1, 2, 3, 4].map((d) => ({ weekday: d, opens_at: "12:00", closes_at: "22:00", is_closed: false })),
  { weekday: 5, opens_at: "12:00", closes_at: "23:00", is_closed: false },
  { weekday: 6, opens_at: "12:00", closes_at: "23:00", is_closed: false },
];

function logOnce(where: string, error: unknown) {
  console.error(`[data] ${where} failed, using fallback:`, error instanceof Error ? error.message : error);
}

export async function getBranches(): Promise<Branch[]> {
  try {
    const { data, error } = await supabasePublic()
      .from("branches").select("slug, city, street, area, phone, map_road, map_water, maps_url")
      .eq("is_active", true).order("sort_order");
    if (error) throw error;
    return data?.length ? data : FALLBACK_BRANCHES;
  } catch (e) { logOnce("branches", e); return FALLBACK_BRANCHES; }
}

export async function getReviews(): Promise<Review[]> {
  try {
    const { data, error } = await supabasePublic()
      .from("reviews").select("author_name, body").eq("is_approved", true).order("sort_order").limit(6);
    if (error) throw error;
    return data?.length ? data : FALLBACK_REVIEWS;
  } catch (e) { logOnce("reviews", e); return FALLBACK_REVIEWS; }
}

export async function getOpeningHours(): Promise<OpeningHours[]> {
  try {
    const { data, error } = await supabasePublic().from("opening_hours").select("*").order("weekday");
    if (error) throw error;
    return data?.length ? data : FALLBACK_HOURS;
  } catch (e) { logOnce("opening_hours", e); return FALLBACK_HOURS; }
}

export async function getMenu(): Promise<{ categories: MenuCategory[]; items: MenuItem[] }> {
  try {
    const db = supabasePublic();
    const [cats, items] = await Promise.all([
      db.from("menu_categories").select("id, name, slug, description, sort_order").order("sort_order"),
      db.from("menu_items").select("id, name, slug, description, price_kobo, image_path, image_alt, is_available, is_signature, dietary, sort_order, category_id").order("sort_order"),
    ]);
    if (cats.error) throw cats.error;
    if (items.error) throw items.error;
    return { categories: cats.data ?? [], items: items.data ?? [] };
  } catch (e) { logOnce("menu", e); return { categories: [], items: [] }; }
}

export async function getSignatureDishes(slugs: string[]): Promise<MenuItem[]> {
  try {
    const { data, error } = await supabasePublic()
      .from("menu_items").select("id, name, slug, description, price_kobo, image_path, image_alt, is_available, is_signature, dietary, sort_order, category_id")
      .in("slug", slugs);
    if (error) throw error;
    return slugs.map((s) => data?.find((d) => d.slug === s)).filter((d): d is MenuItem => !!d);
  } catch (e) { logOnce("signature dishes", e); return []; }
}

// "12:00:00" -> "12:00"
export function hhmm(t: string | null) { return t ? t.slice(0, 5) : ""; }

// Groups the week into the three lines the design shows.
export function hoursSummary(rows: OpeningHours[]) {
  const by = (d: number) => rows.find((r) => r.weekday === d);
  const line = (d: number) => { const r = by(d); return !r || r.is_closed ? "Closed" : `${hhmm(r.opens_at)} to ${hhmm(r.closes_at)}`; };
  return [
    { days: "Monday to Thursday", time: line(1) },
    { days: "Friday and Saturday", time: line(5) },
    { days: "Sunday", time: line(0) },
  ];
}
