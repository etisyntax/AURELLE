-- AURÉLLE / AUR-WEB-001
-- 02. Schema and relationships
-- Tables, primary keys and foreign keys only. Business rules (checks, uniques)
-- are added in 03 so each concern lives in one place.

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  phone       text,
  role        public.app_role not null default 'customer',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.staff_invites (
  id           uuid primary key default gen_random_uuid(),
  email        text not null,
  role         public.app_role not null default 'staff',
  invited_by   uuid references public.profiles (id) on delete set null,
  expires_at   timestamptz not null default (now() + interval '7 days'),
  accepted_at  timestamptz,
  accepted_by  uuid references public.profiles (id) on delete set null,
  revoked_at   timestamptz,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Restaurant configuration
-- ---------------------------------------------------------------------------
-- Public: safe to show any visitor (contact details, deposit rules, cut-offs).
create table public.restaurant_settings (
  id                           smallint primary key default 1,
  name                         text not null default 'AURÉLLE',
  tagline                      text,
  address_line                 text,
  city                         text not null default 'Victoria Island, Lagos',
  phone                        text,
  email                        text,
  whatsapp                     text,
  map_embed_url                text,
  socials                      jsonb not null default '{}'::jsonb,
  announcement_text            text,
  announcement_active          boolean not null default false,
  timezone                     text not null default 'Africa/Lagos',
  slot_minutes                 smallint not null default 30,
  reservation_cutoff_minutes   smallint not null default 90,
  reservation_lead_minutes     smallint not null default 60,
  order_cutoff_minutes         smallint not null default 45,
  booking_window_days          smallint not null default 60,
  max_online_party_size        smallint not null default 12,
  large_party_threshold        smallint not null default 8,
  deposit_large_party_kobo     integer not null default 2000000,
  deposit_private_dining_kobo  integer not null default 5000000,
  updated_at                   timestamptz not null default now()
);

-- Private: operational values only admins (and server code) can read.
create table public.restaurant_settings_private (
  id                    smallint primary key default 1,
  covers_per_slot       smallint not null default 40,
  staff_notify_email    text,
  paystack_live_mode    boolean not null default false,
  updated_at            timestamptz not null default now()
);

create table public.opening_hours (
  weekday    smallint primary key,          -- 0 = Sunday ... 6 = Saturday
  opens_at   time,
  closes_at  time,
  is_closed  boolean not null default false
);

create table public.closed_dates (
  closed_on  date primary key,
  reason     text
);

create table public.delivery_zones (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  fee_kobo     integer not null,
  eta_minutes  smallint not null default 45,
  is_active    boolean not null default true,
  sort_order   smallint not null default 0
);

-- ---------------------------------------------------------------------------
-- Menu
-- ---------------------------------------------------------------------------
create table public.menu_categories (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  slug         text not null,
  description  text,
  sort_order   smallint not null default 0,
  is_active    boolean not null default true
);

create table public.menu_items (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid not null references public.menu_categories (id) on delete restrict,
  name          text not null,
  slug          text not null,
  description   text not null default '',
  price_kobo    integer not null,
  image_path    text,
  image_alt     text,
  is_available  boolean not null default true,
  is_signature  boolean not null default false,
  dietary       text[] not null default '{}',
  sort_order    smallint not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create sequence public.order_number_seq start 10001;

create table public.orders (
  id                 uuid primary key default gen_random_uuid(),
  order_no           text not null default ('AUR-' || nextval('public.order_number_seq')::text),
  user_id            uuid references public.profiles (id) on delete set null,
  customer_name      text not null,
  email              text not null,
  phone              text not null,
  fulfilment         public.fulfilment_type not null,
  zone_id            uuid references public.delivery_zones (id) on delete restrict,
  address_line       text,
  address_notes      text,
  subtotal_kobo      integer not null,
  delivery_fee_kobo  integer not null default 0,
  total_kobo         integer not null,
  payment_method     public.payment_method not null,
  payment_status     public.payment_status not null default 'unpaid',
  paystack_ref       text,
  paid_at            timestamptz,
  status             public.order_status not null default 'pending',
  assigned_to        uuid references public.profiles (id) on delete set null,
  notes              text,
  cancel_reason      text,
  idempotency_key    uuid not null,
  track_token_hash   text not null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table public.order_items (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  menu_item_id     uuid references public.menu_items (id) on delete set null,
  name_snapshot    text not null,
  unit_price_kobo  integer not null,
  qty              smallint not null,
  line_total_kobo  integer generated always as (unit_price_kobo * qty) stored
);

-- ---------------------------------------------------------------------------
-- Experiences and reservations
-- ---------------------------------------------------------------------------
create table public.experiences (
  id                uuid primary key default gen_random_uuid(),
  title             text not null,
  slug              text not null,
  kicker            text,
  summary           text not null default '',
  body              text not null default '',
  image_path        text,
  image_alt         text,
  cta               public.experience_cta not null default 'reserve',
  requires_deposit  boolean not null default false,
  sort_order        smallint not null default 0,
  is_published      boolean not null default true,
  updated_at        timestamptz not null default now()
);

create sequence public.reservation_number_seq start 5001;

create table public.reservations (
  id                      uuid primary key default gen_random_uuid(),
  ref_no                  text not null default ('RSV-' || nextval('public.reservation_number_seq')::text),
  user_id                 uuid references public.profiles (id) on delete set null,
  experience_id           uuid references public.experiences (id) on delete set null,
  name                    text not null,
  email                   text not null,
  phone                   text not null,
  reservation_date        date not null,
  slot_time               time not null,
  guests                  smallint not null,
  occasion                public.reservation_occasion not null default 'none',
  special_requests        text,
  status                  public.reservation_status not null default 'pending',
  staff_notes             text,
  deposit_required        boolean not null default false,
  deposit_amount_kobo     integer not null default 0,
  deposit_payment_status  public.payment_status not null default 'unpaid',
  deposit_paystack_ref    text,
  deposit_paid_at         timestamptz,
  deposit_refund_status   public.refund_status not null default 'not_applicable',
  deposit_refunded_at     timestamptz,
  idempotency_key         uuid not null,
  track_token_hash        text not null,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Messages, reviews, notifications, payment log
-- ---------------------------------------------------------------------------
create table public.enquiries (
  id              uuid primary key default gen_random_uuid(),
  experience_id   uuid references public.experiences (id) on delete set null,
  name            text not null,
  email           text not null,
  phone           text,
  subject         text not null default 'General enquiry',
  message         text not null,
  preferred_date  date,
  guests          smallint,
  is_read         boolean not null default false,
  created_at      timestamptz not null default now()
);

create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  author_name  text not null,
  body         text not null,
  rating       smallint not null default 5,
  is_demo      boolean not null default true,
  is_approved  boolean not null default false,
  sort_order   smallint not null default 0,
  created_at   timestamptz not null default now()
);

create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  title       text not null,
  body        text not null default '',
  link        text,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Every Paystack event we process, so a replayed webhook is never applied twice.
create table public.payment_events (
  id           text primary key,             -- Paystack reference + event name
  reference    text not null,
  event        text not null,
  amount_kobo  integer,
  payload      jsonb not null,
  received_at  timestamptz not null default now()
);
