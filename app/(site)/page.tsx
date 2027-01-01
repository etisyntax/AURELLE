import { Hero } from "@/components/home/Hero";
import { FILM_DISH_SLUGS } from "@/lib/film-dishes";
import { Cities, MenuCard, Kitchen, HOME_DISH_SLUGS } from "@/components/home/Sections";
import { Scene } from "@/components/home/Scene";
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
        <Scene id="cities"><Cities branches={branches} hours={hours} /></Scene>
        {dishes.length > 0 && <Scene id="menu"><MenuCard dishes={dishes} total={total} /></Scene>}
        <Scene id="story"><Kitchen /></Scene>
        <Scene id="experiences" last={!reviews.length}><Experiences /></Scene>
        {reviews.length > 0 && <Scene id="reviews" last><Reviews reviews={reviews} /></Scene>}
      </main>
    </>
  );
}
