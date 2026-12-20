import { Hero } from "@/components/home/Hero";
import { House, Signature, Philosophy, PrivateDining } from "@/components/home/Sections";
import { Experiences } from "@/components/home/Experiences";
import { Reviews } from "@/components/home/Reviews";
import { Visit } from "@/components/home/Visit";
import { getBranches, getOpeningHours, getReviews, getSignatureDishes, hoursSummary } from "@/lib/data/public";

// Rebuilt in the background at most every five minutes, so menu prices,
// reviews and opening hours changed in the dashboard show up without a deploy.
export const revalidate = 300;

const SIGNATURE_SLUGS = ["grilled-tiger-prawns", "aurelle-signature-jollof", "grilled-ribeye-steak"];

export default async function HomePage() {
  const [branches, reviews, hours, dishes] = await Promise.all([
    getBranches(), getReviews(), getOpeningHours(), getSignatureDishes(SIGNATURE_SLUGS),
  ]);
  return (
    <>
      <Hero branches={branches} />
      <main>
        <House />
        <Signature dishes={dishes} />
        <Philosophy />
        <Experiences />
        <PrivateDining />
        <Reviews reviews={reviews} />
        <Visit branches={branches} hours={hoursSummary(hours)} />
      </main>
    </>
  );
}
