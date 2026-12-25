# AURÉLLE: Architecture (Phase 1 foundation)

Project AUR-WEB-001. Next.js 15 (App Router), Tailwind CSS 4, Framer Motion, Lucide, Supabase, Paystack, Resend, Vercel.

## 1. How a request is protected

There are three locks, and each one would stop an attacker on its own:

1. **Middleware** (`middleware.ts`) redirects people away from `/account`, `/staff` and `/admin` if their role doesn't fit. This gives clean redirects, but it is a convenience, not the real lock.
2. **Server layouts** (`app/*/layout.tsx`) check the role again with `requireRole()` before any page renders.
3. **The database** decides everything that matters. Row Level Security limits which rows each role can see. Column privileges limit which fields it can change. Triggers enforce the business rules. Even a hand-crafted API call with a valid login can't get past these.

## 2. Server and browser code

| Location | Runs in | Can hold secrets |
| --- | --- | --- |
| `lib/server/*` | server only (`import "server-only"`) | yes: Paystack secret, Resend key |
| `lib/supabase/admin.ts` | server only | yes: Supabase secret key |
| `lib/supabase/server.ts` | server only | no, anon key acting as the visitor |
| `lib/supabase/browser.ts` | browser | no, anon key |
| `lib/env.ts`, `lib/money.ts`, `lib/time.ts`, `lib/errors.ts`, `lib/auth/roles.ts` | anywhere | no |

If a browser component imports a `server-only` file, the build fails. A secret can't ship to the browser by mistake.

## 3. Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | public | Absolute URLs, Open Graph data, Paystack callback |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public | Publishable key (`sb_publishable_`), always filtered by RLS |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | public | Paystack test public key (optional until Phase 5) |
| `SUPABASE_SECRET_KEY` | server | Secret key (`sb_secret_`): payments, webhooks, guest tracking |
| `PAYSTACK_SECRET_KEY` | server | Verify payments and webhook signatures (optional until Phase 5) |
| `RESEND_API_KEY` | server | Transactional email (optional until Phase 5) |
| `EMAIL_FROM` | server | Sender name and address (optional until Phase 5) |

Secrets are read only when the feature that needs them runs, so the site deploys before Paystack and Resend are configured. Real values live only in Vercel (and `.env.local`, which git ignores). `.env.example` is the committed template.

Server code runs in Vercel's Dublin region (`dub1`, set in `vercel.json`), next to the Supabase project in eu-west-1 (Ireland), so each database call stays short. Middleware runs only on /account, /staff and /admin; public pages are cached and never wait on Supabase.

## 4. Database

### Migration order

| File | Contents |
| --- | --- |
| `20261220000100_enums.sql` | Enum types. These come first because tables use them as column types |
| `20261220000200_schema.sql` | Tables and relationships |
| `20261220000300_constraints.sql` | Checks and unique rules |
| `20261220000400_functions_triggers.sql` | Business logic, triggers, server-only payment functions |
| `20261220000500_rls_policies.sql` | Privileges, RLS policies, Realtime publication |
| `20261220000600_indexes.sql` | Indexes matched to real queries |
| `20261220000700_seed.sql` | Fictional working data from the brief |
| `20261220000800_full_menu.sql` | Expands the menu to 100 items (58 dishes, 42 drinks) |

Run them in this order, once each, in the Supabase SQL editor. Later changes go in new files with later timestamps. A migration that has already run is never edited.

### Tables

The 11 tables from the brief are `profiles`, `menu_categories`, `menu_items`, `orders`, `order_items`, `reservations`, `experiences`, `enquiries`, `reviews`, `notifications` and `restaurant_settings`. Six more support the approved additions:

- `restaurant_settings_private`: cover capacity per slot, the staff notification email and the live mode switch. Only admins can read it (amendment 7).
- `opening_hours` and `closed_dates`: the weekly schedule and holidays. Reservations and ordering both use them.
- `delivery_zones`: each zone's fee, editable by the admin.
- `staff_invites`: invitations with expiry, accepted and revoked fields (amendment 3).
- `payment_events`: each Paystack event is stored once, so a replayed webhook is never applied twice.

### How the client amendments are met

| Amendment | Implementation |
| --- | --- |
| 1. Deposit fields | `deposit_required`, `deposit_amount_kobo`, `deposit_payment_status`, `deposit_paystack_ref`, `deposit_paid_at`, plus `deposit_refund_status` and `deposit_refunded_at`. A check constraint blocks `confirmed` until the deposit is `paid`. Cancelling a paid booking puts its refund in the queue automatically. Only admins can mark a refund. |
| 2. Tracking security | A 48-character random token is returned once. Only its SHA-256 hash is stored. Lookups go through `get_order_by_token` and `get_reservation_by_token`, which only the service role can call. |
| 3. Staff invitations | `expires_at`, `accepted_at`, `accepted_by`, `revoked_at`. Only one open invite is allowed per email. A role is granted only after the email address is **confirmed**. |
| 4. Order protection | `idempotency_key uuid not null unique` on orders (and on reservations). A repeat submit returns the existing record. |
| 5. Customer permissions | Customers can update only `full_name` and `phone` on their profile. They have no write access to totals, payment fields or reservation status. A trigger blocks role changes. |
| 6. Reservation concurrency | `create_reservation` takes a transaction advisory lock per date and slot, then counts **guests** against `covers_per_slot`. Tested with two simultaneous sessions. |
| 7. Public settings | Settings are split into a public table and a private table. RLS on the private table allows admins only. |

### Initial administrator

The seed adds an admin invite for `okongoodwill13@gmail.com`. To activate it, register on the site with that email and confirm the email link. Until the address is confirmed, the account is an ordinary customer. Every other sign-up is always a customer.

### Money and time

All prices are integer kobo (₦15,000 is stored as `1500000`). Totals are always worked out in the database from `menu_items`. All schedule logic runs in `Africa/Lagos` (WAT).

## 5. Testing the database

`supabase/tests/` contains a local harness that imitates Supabase's auth and API roles, then runs 125 behaviour checks as a guest, a customer, staff, the admin and the server. The concurrency test is run separately with two parallel sessions.

```
npm run test:db     # needs a local Postgres 16 on /tmp/pg:5544
```

## 6. Phases

1. Foundation (this commit)
2. UI/UX design in Claude Design: home, menu, story, experiences, reservations, ordering, dashboards
3. Frontend: public pages, components, motion
4. Backend wiring: auth, account, staff and admin dashboards, API routes (currently returning 501)
5. Integrations: Paystack, Resend templates, maps
6. Testing: functional, mobile, security, performance
7. Deployment and documentation
