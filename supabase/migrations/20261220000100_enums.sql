-- AURÉLLE / AUR-WEB-001
-- 01. Enum types
-- Runs first because the tables in 02 use these types as column types.
-- Statuses live here so the database itself rejects any value that is not on the list.

create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('customer', 'staff', 'admin');

-- "ready" is shown as "Ready for Pickup" or "Out for Delivery" depending on fulfilment.
create type public.order_status as enum (
  'pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'
);

create type public.fulfilment_type as enum ('delivery', 'pickup');

create type public.payment_method as enum ('paystack', 'cash');

-- Used for both order payments and reservation deposits.
create type public.payment_status as enum ('unpaid', 'pending', 'paid', 'failed');

create type public.refund_status as enum ('not_applicable', 'pending', 'refunded', 'forfeited');

create type public.reservation_status as enum ('pending', 'confirmed', 'cancelled', 'completed');

create type public.reservation_occasion as enum (
  'none', 'birthday', 'anniversary', 'date_night', 'business', 'celebration', 'other'
);

create type public.experience_cta as enum ('reserve', 'enquire');
