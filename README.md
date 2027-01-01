# AURÉLLE: Modern Dining

The website and operations platform for AURÉLLE, a premium restaurant with kitchens in Lagos, Abuja and Port Harcourt. Guests book tables, order for delivery or pickup and follow their orders. Each kitchen's staff run their own bookings, orders and sold-out dishes. The owner sees takings, downloads statements, manages the team and sets menu prices.

**Live:** [aurelle-hq.vercel.app](https://aurelle-hq.vercel.app)

> Portfolio project (AUR-WEB-001), built from a client-style brief. The business, people, prices and reviews are working data, not a real restaurant.

![Homepage](docs/screenshots/home.jpg)

## What it does

**Guests**
- Book a table at any of the three restaurants, with live free times per kitchen, a booking reference, tracking link and calendar file
- Browse 100 dishes and drinks, each with a photo
- Order for delivery or pickup, paying on delivery or at pickup: delivery areas and fees per kitchen, prices always read from the database, sold-out dishes greyed out per kitchen
- An account with upcoming bookings, live order progress, "Order again", saved details, and cancelling within the rules; earlier guest bookings join the account once the email is confirmed
- Experiences and private dining, a contact form, privacy notice and terms

**Staff** (one kitchen each)
- Bookings by day with confirm, seated, notes and cancel
- A live orders board (New, In the kitchen, Ready) with timers, late flags and an optional new-order chime
- Sold out for the rest of today at their kitchen, resetting the next morning

**Admin**
- Takings with comparisons to the previous period, best sellers, a breakdown by kitchen, and every order listed like a bank statement (by day or month, filter and sort)
- Statement download for any period as Excel (CSV) or PDF
- Team: add staff by email address with a role and kitchen, change roles and remove people
- Menu prices, signature dishes and taking dishes off the menu
- A messages inbox for contact and event enquiries

| Menu | Booking |
| --- | --- |
| ![The menu, Nigerian dishes](docs/screenshots/menu.jpg) | ![Book a table](docs/screenshots/reservations.jpg) |

| Kitchen orders board | Admin takings |
| --- | --- |
| ![Staff orders board](docs/screenshots/staff-orders.jpg) | ![Admin takings](docs/screenshots/admin-takings.jpg) |

The staff and admin screens show sample data.

## Still to come

- Online card payment and deposits (Paystack). Until then, groups that need a deposit are sent to the restaurant to book.

## Stack

Next.js 15 (App Router, server actions) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Realtime) · Zod · Vercel (Dublin region, next to the database in Ireland)

## How it stays safe

- Row Level Security on every table. Guests see only their own records, staff only their own kitchen, admins everything. Only an admin can give someone a staff or admin role, by invite or by changing their role, and nobody can change their own.
- Prices, totals and statuses are set in the database, never trusted from the browser. Order and booking steps are enforced by triggers, so a status can't skip ahead.
- Every order and booking carries a one-time key, so a double tap or a retry never creates a duplicate.
- Server-only code (secret key, admin client) is kept apart from browser code with `server-only`.
- Contact messages go through one checked function with a per-email daily limit and a spam trap.
- 125 database behaviour tests run every role against the real migrations.

## Credits

Photographs are from [Unsplash](https://unsplash.com), used under the Unsplash licence. The homepage film (`lib/film.ts`) is drawn with WebGL 2 and no library; its own pictures are in `public/film/`.

## Getting started

1. Create a Supabase project. In the SQL editor, run the files in `supabase/migrations/` in filename order.
2. In Supabase → Authentication → URL Configuration, set the Site URL to your site and add `https://your-site/**` to Redirect URLs.
3. Copy `.env.example` to `.env.local` and fill in the values. On Vercel, add the same variables in the project settings.
4. `npm install`, then `npm run dev`.
5. Register with the admin email from the seed and confirm it. That account then opens `/admin`.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Local development server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run test:db` | Runs all migrations and the database behaviour tests on a local Postgres |

## Documentation

- [Architecture](docs/ARCHITECTURE.md): security model, environment variables, database design and migrations
- [Components](components/README.md): component groups and rules
