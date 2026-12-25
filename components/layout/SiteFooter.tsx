import Link from "next/link";
import { Wordmark } from "@/components/layout/Logo";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { InstagramIcon, FacebookIcon, XIcon } from "@/components/ui/icons";
import type { Branch } from "@/lib/data/public";

const socials = [
  { label: "Instagram", href: "https://instagram.com/", Icon: InstagramIcon },
  { label: "Facebook", href: "https://facebook.com/", Icon: FacebookIcon },
  { label: "X", href: "https://x.com/", Icon: XIcon },
];

export function SiteFooter({ branches }: { branches: Branch[] }) {
  return (
    <footer className="p-6 pb-28 md:pb-6">
      <div className="border border-ivory/[0.08] bg-[#17120f] px-[22px] pb-7 pt-12 md:px-14 md:pt-[72px]">
        <div className="grid items-end gap-10 md:grid-cols-12 md:gap-6">
          <div className="md:col-span-6">
            <Wordmark className="block text-5xl font-light leading-none tracking-[0.08em] md:text-[64px]" />
            <p className="mt-3.5 text-taupe">Modern dining in Lagos, Abuja and Port Harcourt.</p>
          </div>
          <div className="md:col-span-5 md:col-start-8"><NewsletterForm /></div>
        </div>

        <div className="mt-14 grid gap-9 border-t border-ivory/12 pt-10 text-sm md:mt-[72px] md:grid-cols-12 md:gap-6">
          {branches.map((b) => (
            <div key={b.slug} className="md:col-span-3">
              <div className="font-display text-[26px]">{b.city}</div>
              <p className="mt-2.5 leading-[1.7] text-taupe">{b.street}<br />{b.area}<br /><a href={`tel:${b.phone.replace(/\s/g, "")}`} className="lnk hit">{b.phone}</a></p>
            </div>
          ))}
          <nav aria-label="Footer" className="flex flex-col gap-2.5 md:col-span-3">
            <span className="eyebrow mb-1 text-[10px] text-gold">Explore</span>
            {[["/menu", "Menu"], ["/experiences", "Experiences"], ["/reservations", "Reservations"], ["/order", "Order Online"], ["/contact", "Contact"]].map(([h, l]) => (
              <Link key={h} href={h} className="lnk hit self-start">{l}</Link>
            ))}
          </nav>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-[18px] border-t border-ivory/12 pt-6 text-xs text-taupe">
          <span>© {new Date().getFullYear()} AURÉLLE. All rights reserved.</span>
          <div className="flex gap-2.5">
            {socials.map(({ label, href, Icon }) => (
              <a key={label} href={href} aria-label={label} target="_blank" rel="noopener noreferrer"
                className="inline-flex h-11 w-11 items-center justify-center border border-ivory/20 text-ivory transition-colors hover:border-gold hover:text-gold">
                <Icon />
              </a>
            ))}
          </div>
          <span className="flex gap-6"><Link href="/privacy" className="lnk hit">Privacy</Link><Link href="/terms" className="lnk hit">Terms</Link><Link href="/privacy#cookies" className="lnk hit">Cookies</Link></span>
        </div>
      </div>
    </footer>
  );
}
