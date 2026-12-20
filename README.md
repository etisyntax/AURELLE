# AURÉLLE: Modern Dining

The website and operations platform for AURÉLLE, a premium contemporary restaurant in Victoria Island, Lagos. Guests can browse the menu, order online and request tables. Staff run the day's orders and bookings, and the restaurant manages its menu, experiences and settings from an admin dashboard.

> Portfolio project (AUR-WEB-001). The business, prices, hours and testimonials are fictional working data.

## Stack

Next.js 15 (App Router) · Tailwind CSS 4 · Framer Motion · Lucide · Supabase (Auth, Postgres, Storage, Realtime) · Paystack (test mode) · Resend · Vercel

## Status

**Phase 1: Foundation complete.** This covers the project structure, environment plan, full database schema with RLS, and role-protected routing. The public pages are reserved routes for now, and the API routes return `501` until they are built in Phase 4.

## Getting started

1. Create a Supabase project. In the SQL editor, run the files in `supabase/migrations/` in filename order.
2. Copy `.env.example` to `.env.local` and fill in the values. On Vercel, add the same variables in the project settings.
3. `npm install`, then `npm run dev`.
4. Register with the admin email from the seed and confirm it. That account then opens `/admin`.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Local development server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run test:db` | Runs all migrations and the database behaviour tests on a local Postgres |

## Documentation

- [Architecture](docs/ARCHITECTURE.md): security model, environment variables, database design and migration strategy
- [Components](components/README.md): component groups and rules
