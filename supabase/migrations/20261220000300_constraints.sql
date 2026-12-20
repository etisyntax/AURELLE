-- AURÉLLE / AUR-WEB-001
-- 03. Constraints
-- Business rules the database enforces no matter which code path writes the row.

-- Single-row settings tables
alter table public.restaurant_settings
  add constraint restaurant_settings_single_row check (id = 1),
  add constraint restaurant_settings_slot check (slot_minutes in (15, 30, 60)),
  add constraint restaurant_settings_cutoffs check (
    reservation_cutoff_minutes between 0 and 300 and order_cutoff_minutes between 0 and 300
    and reservation_lead_minutes between 0 and 1440),
  add constraint restaurant_settings_party check (
    max_online_party_size between 1 and 50 and large_party_threshold between 2 and 50),
  add constraint restaurant_settings_deposits check (
    deposit_large_party_kobo >= 0 and deposit_private_dining_kobo >= 0),
  add constraint restaurant_settings_window check (booking_window_days between 1 and 365);

alter table public.restaurant_settings_private
  add constraint restaurant_settings_private_single_row check (id = 1),
  add constraint restaurant_settings_private_covers check (covers_per_slot between 1 and 500);

-- Hours
alter table public.opening_hours
  add constraint opening_hours_weekday check (weekday between 0 and 6),
  add constraint opening_hours_times check (
    is_closed or (opens_at is not null and closes_at is not null and closes_at > opens_at));

-- Profiles
alter table public.profiles
  add constraint profiles_email_lower check (email = lower(email));

-- Staff invites
alter table public.staff_invites
  add constraint staff_invites_email_lower check (email = lower(email)),
  add constraint staff_invites_role check (role in ('staff', 'admin')),
  add constraint staff_invites_accepted_pair check ((accepted_at is null) = (accepted_by is null)),
  add constraint staff_invites_not_both check (not (accepted_at is not null and revoked_at is not null));

-- Delivery zones
alter table public.delivery_zones
  add constraint delivery_zones_name_key unique (name),
  add constraint delivery_zones_fee check (fee_kobo >= 0);

-- Menu
alter table public.menu_categories
  add constraint menu_categories_slug_key unique (slug);

alter table public.menu_items
  add constraint menu_items_slug_key unique (slug),
  add constraint menu_items_price check (price_kobo > 0),
  add constraint menu_items_name_len check (char_length(name) between 2 and 80);

-- Orders
alter table public.orders
  add constraint orders_order_no_key unique (order_no),
  add constraint orders_idempotency_key_key unique (idempotency_key),
  add constraint orders_track_token_hash_key unique (track_token_hash),
  add constraint orders_paystack_ref_key unique (paystack_ref),
  add constraint orders_amounts check (
    subtotal_kobo > 0 and delivery_fee_kobo >= 0 and total_kobo = subtotal_kobo + delivery_fee_kobo),
  add constraint orders_delivery_fields check (
    (fulfilment = 'delivery' and zone_id is not null and address_line is not null)
    or (fulfilment = 'pickup' and delivery_fee_kobo = 0)),
  add constraint orders_paid_at check ((payment_status = 'paid') = (paid_at is not null)),
  -- A card order cannot move into the kitchen until Paystack payment is verified.
  add constraint orders_paystack_before_kitchen check (
    payment_method <> 'paystack'
    or payment_status = 'paid'
    or status in ('pending', 'cancelled'));

alter table public.order_items
  add constraint order_items_qty check (qty between 1 and 50),
  add constraint order_items_price check (unit_price_kobo > 0);

-- Experiences
alter table public.experiences
  add constraint experiences_slug_key unique (slug);

-- Reservations
alter table public.reservations
  add constraint reservations_ref_no_key unique (ref_no),
  add constraint reservations_idempotency_key_key unique (idempotency_key),
  add constraint reservations_track_token_hash_key unique (track_token_hash),
  add constraint reservations_deposit_ref_key unique (deposit_paystack_ref),
  add constraint reservations_guests check (guests between 1 and 50),
  add constraint reservations_deposit_amount check (
    (deposit_required and deposit_amount_kobo > 0) or (not deposit_required and deposit_amount_kobo = 0)),
  add constraint reservations_deposit_paid_at check (
    (deposit_payment_status = 'paid') = (deposit_paid_at is not null)),
  -- Client rule: a reservation needing a deposit cannot be confirmed until it is paid.
  add constraint reservations_confirm_needs_deposit check (
    status <> 'confirmed' or not deposit_required or deposit_payment_status = 'paid'),
  add constraint reservations_refund_needs_payment check (
    deposit_refund_status = 'not_applicable' or deposit_payment_status = 'paid'),
  add constraint reservations_refunded_at check (
    (deposit_refund_status = 'refunded') = (deposit_refunded_at is not null));

-- Messages and reviews
alter table public.enquiries
  add constraint enquiries_message_len check (char_length(message) between 5 and 4000),
  add constraint enquiries_name_len check (char_length(name) between 2 and 120);

alter table public.reviews
  add constraint reviews_rating check (rating between 1 and 5);
