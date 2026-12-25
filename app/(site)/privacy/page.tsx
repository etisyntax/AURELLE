import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy and Cookies",
  description: "How AURÉLLE collects, uses and protects your personal data, and the small number of cookies the site uses.",
};

const EMAIL = "privacy@aurelle.ng";

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy and cookies"
      updated="25 December 2026"
      intro={<p>AURÉLLE runs restaurants in Lagos, Abuja and Port Harcourt. This notice explains what personal data we collect when you book, order or contact us, why we need it, and the choices you have. We follow the Nigeria Data Protection Act 2023, which is enforced by the Nigeria Data Protection Commission (NDPC).</p>}
      sections={[
        {
          id: "what", title: "What we collect",
          body: (
            <ul>
              <li><strong>Bookings:</strong> your name, email, phone number, the date, time and size of your party, the occasion, and any requests you add.</li>
              <li><strong>Orders:</strong> your name, email, phone number, delivery address and notes, and what you ordered.</li>
              <li><strong>Your account:</strong> your email, name and phone number. Your password is held by our sign-in provider in a scrambled form we can&rsquo;t read.</li>
              <li><strong>Messages:</strong> what you send through the contact or events form.</li>
              <li><strong>Newsletter:</strong> your email, only if you subscribe.</li>
            </ul>
          ),
        },
        {
          id: "why", title: "Why we use it",
          body: (
            <>
              <ul>
                <li>To hold your table, prepare and deliver your order, and contact you about them. This is needed to do what you asked.</li>
                <li>To keep your account, so you can see your bookings and orders and order again.</li>
                <li>To reply to your messages.</li>
                <li>To send the newsletter, only with your consent. Every email has a link to unsubscribe.</li>
                <li>To keep the site secure and stop abuse, such as repeated fake orders.</li>
                <li>To keep sales records that tax law requires.</li>
              </ul>
              <p>We don&rsquo;t sell your data, and we don&rsquo;t use it for advertising.</p>
            </>
          ),
        },
        {
          id: "who", title: "Who can see it",
          body: (
            <>
              <p>The team at the restaurant you booked or ordered from sees what they need to look after you. Managers see records for all three restaurants.</p>
              <p>We use a small number of service providers who handle data only on our instructions:</p>
              <ul>
                <li><strong>Supabase</strong> stores our database and runs sign-in. Our data is stored in Ireland, in the European Union.</li>
                <li><strong>Vercel</strong> hosts the website.</li>
                <li><strong>Paystack</strong> processes card payments, if you pay online. We never see or store your full card number.</li>
              </ul>
              <p>Because our database is held in the EU, your data leaves Nigeria. The EU&rsquo;s data protection law gives it a level of protection at least equal to Nigerian law.</p>
            </>
          ),
        },
        {
          id: "keep", title: "How long we keep it",
          body: (
            <ul>
              <li>Bookings and orders: six years, for tax and accounting records.</li>
              <li>Messages: two years after our last reply.</li>
              <li>Your account: until you ask us to delete it. Your booking and order history then stays only as the records above require.</li>
              <li>Newsletter: until you unsubscribe.</li>
            </ul>
          ),
        },
        {
          id: "rights", title: "Your rights",
          body: (
            <>
              <p>You can ask us to:</p>
              <ul>
                <li>give you a copy of the personal data we hold about you;</li>
                <li>correct anything that&rsquo;s wrong (you can change your name and phone yourself in your account);</li>
                <li>delete your data, where we don&rsquo;t need to keep it by law;</li>
                <li>stop or limit how we use it, or send it to you in a format you can take elsewhere;</li>
                <li>withdraw your consent to the newsletter at any time.</li>
              </ul>
              <p>Email <a href={`mailto:${EMAIL}`}>{EMAIL}</a> from the address on your account or booking. We aim to reply within 30 days.</p>
              <p>If you&rsquo;re unhappy with how we&rsquo;ve handled your data, you can complain to the Nigeria Data Protection Commission at <a href="https://ndpc.gov.ng" target="_blank" rel="noopener noreferrer">ndpc.gov.ng</a>.</p>
            </>
          ),
        },
        {
          id: "security", title: "Keeping it safe",
          body: <p>Every connection to the site is encrypted. Staff can only see records for their own restaurant, and only managers can see everyone&rsquo;s. Access to the database is locked down so that one guest can never see another guest&rsquo;s bookings or orders.</p>,
        },
        {
          id: "cookies", title: "Cookies",
          body: (
            <>
              <p>We keep this short because we use very few. There are no advertising or tracking cookies, so you won&rsquo;t see a cookie banner.</p>
              <ul>
                <li><strong>Sign-in cookies</strong> (named starting with <code>sb-</code>): keep you signed in to your account. Only set when you sign in.</li>
                <li><strong>Your basket</strong> (<code>aurelle.cart.v1</code>, stored in your browser): remembers the dishes you added.</li>
                <li><strong>Order choices</strong> (<code>aurelle.order.prefs.v1</code>, stored in your browser): remembers your kitchen and delivery or pickup.</li>
              </ul>
              <p>You can clear these at any time in your browser settings. The site still works, but you&rsquo;ll be signed out and your basket will be empty.</p>
            </>
          ),
        },
        {
          id: "contact", title: "Contact",
          body: <p>For anything about your data, email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. We&rsquo;ll update this notice when the way we use data changes, and change the date at the top.</p>,
        },
      ]}
    />
  );
}
