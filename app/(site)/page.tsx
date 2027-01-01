import { Hero } from "@/components/home/Hero";
import { FILM_DISH_SLUGS } from "@/lib/film-dishes";
import { Cities, MenuCard, Kitchen, HOME_DISH_SLUGS } from "@/components/home/Sections";
import { FadeSection } from "@/components/home/FadeSection";
import { Experiences } from "@/components/home/Experiences";
import { Reviews } from "@/components/home/Reviews";
import { getBranches, getMenuCount, getOpeningHours, getReviews, getSignatureDishes } from "@/lib/data/public";

// Rebuilt in the background at most every five minutes, so prices, reviews and
// hours changed in the dashboard show up without a deploy. "Open now" and the
// booking times are worked out in the visitor's browser, so they are never stale.
export const revalidate = 300;

export default async function HomePage() {
  const [branches, reviews, hours, dishes, filmDishes, total] = await Promise.all([
    getBranches(), getReviews(), getOpeningHours(), getSignatureDishes(HOME_DISH_SLUGS), getSignatureDishes(FILM_DISH_SLUGS), getMenuCount(),
  ]);
  return (
    <>
      <Hero branches={branches} hours={hours} dishes={filmDishes} />
      <main>
        <FadeSection><Cities branches={branches} hours={hours} /></FadeSection>
        {dishes.length > 0 && <FadeSection><MenuCard dishes={dishes} total={total} /></FadeSection>}
        <FadeSection><Kitchen /></FadeSection>
        <FadeSection><Experiences /></FadeSection>
        <FadeSection><Reviews reviews={reviews} /></FadeSection>
      </main>
    </>
  );
}
