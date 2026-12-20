-- AURÉLLE / AUR-WEB-001
-- 04. Functions and triggers
-- Every function pins search_path to '' and names objects in full, so nobody can
-- trick a privileged function by creating look-alike objects in another schema.

-- ===========================================================================
-- Helpers
-- ===========================================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- True when the caller is not a normal signed-in or anonymous API user:
-- server code using the service role, the SQL editor, or a privileged function.
create or replace function public.is_trusted_context()
returns boolean language sql stable set search_path = '' as $$
  select current_user not in ('authenticated', 'anon');
$$;

create or replace function public.current_app_role()
returns public.app_role language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_staff_or_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role in ('staff', 'admin') from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.hash_token(p_token text)
returns text language sql immutable set search_path = '' as $$
  select encode(extensions.digest(p_token, 'sha256'), 'hex');
$$;

create or replace function public.new_token()
returns text language sql volatile set search_path = '' as $$
  select encode(extensions.gen_random_bytes(24), 'hex');
$$;

-- Current wall-clock time at the restaurant (WAT).
create or replace function public.restaurant_now()
returns timestamp language sql stable set search_path = '' as $$
  select now() at time zone (select timezone from public.restaurant_settings where id = 1);
$$;

-- ===========================================================================
-- updated_at triggers
-- ===========================================================================
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_menu_items_updated before update on public.menu_items
  for each row execute function public.set_updated_at();
create trigger trg_orders_updated before update on public.orders
  for each row execute function public.set_updated_at();
create trigger trg_reservations_updated before update on public.reservations
  for each row execute function public.set_updated_at();
create trigger trg_experiences_updated before update on public.experiences
  for each row execute function public.set_updated_at();
create trigger trg_settings_updated before update on public.restaurant_settings
  for each row execute function public.set_updated_at();
create trigger trg_settings_private_updated before update on public.restaurant_settings_private
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- Accounts, roles and staff invitations
-- ===========================================================================

-- Grants a staff or admin role only when the email has been CONFIRMED and a
-- live invite exists. Signing up with the admin's email without owning the
-- inbox therefore gets nothing.
create or replace function public.apply_staff_invite(p_user_id uuid, p_email text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_invite public.staff_invites%rowtype;
begin
  select * into v_invite
  from public.staff_invites
  where email = lower(p_email)
    and accepted_at is null
    and revoked_at is null
    and expires_at > now()
  order by created_at desc
  limit 1
  for update;

  if not found then
    return;
  end if;

  update public.profiles set role = v_invite.role where id = p_user_id;
  update public.staff_invites
     set accepted_at = now(), accepted_by = p_user_id
   where id = v_invite.id;
end $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    lower(new.email),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    'customer'                                   -- always customer at sign-up
  );
  if new.email_confirmed_at is not null then
    perform public.apply_staff_invite(new.id, new.email);
  end if;
  return new;
end $$;

create or replace function public.handle_user_confirmed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    perform public.apply_staff_invite(new.id, new.email);
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
create trigger on_auth_user_confirmed after update of email_confirmed_at on auth.users
  for each row execute function public.handle_user_confirmed();

-- Blocks self-promotion. Only admins (or trusted server code) change roles,
-- and an admin cannot change their own role, so the site can't lose its last admin by accident.
create or replace function public.guard_profile_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.email is distinct from old.email and not public.is_trusted_context() then
    raise exception 'email_change_not_allowed' using errcode = '42501';
  end if;
  if new.role is distinct from old.role and not public.is_trusted_context() then
    if not public.is_admin() then
      raise exception 'role_change_not_allowed' using errcode = '42501';
    end if;
    if old.id = auth.uid() then
      raise exception 'cannot_change_own_role' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create trigger trg_profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ===========================================================================
-- Schedule rules (shared by reservations and ordering)
-- ===========================================================================

-- Returns null when the slot can be booked, otherwise a reason code the UI can translate.
create or replace function public.slot_problem(p_date date, p_slot time)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  s      public.restaurant_settings%rowtype;
  h      public.opening_hours%rowtype;
  v_now  timestamp := public.restaurant_now();
  v_last time;
begin
  select * into s from public.restaurant_settings where id = 1;

  if p_date < v_now::date then return 'date_in_past'; end if;
  if p_date > v_now::date + s.booking_window_days then return 'date_too_far'; end if;
  if exists (select 1 from public.closed_dates where closed_on = p_date) then return 'closed_date'; end if;

  select * into h from public.opening_hours where weekday = extract(dow from p_date)::smallint;
  if not found or h.is_closed then return 'closed_day'; end if;

  v_last := h.closes_at - make_interval(mins => s.reservation_cutoff_minutes);
  if p_slot < h.opens_at or p_slot > v_last then return 'outside_hours'; end if;

  if (extract(epoch from (p_slot - h.opens_at))::int % (s.slot_minutes * 60)) <> 0 then
    return 'invalid_slot';
  end if;

  if (p_date + p_slot) < v_now + make_interval(mins => s.reservation_lead_minutes) then
    return 'too_soon';
  end if;

  return null;
end $$;

create or replace function public.ordering_problem()
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  s      public.restaurant_settings%rowtype;
  h      public.opening_hours%rowtype;
  v_now  timestamp := public.restaurant_now();
begin
  select * into s from public.restaurant_settings where id = 1;
  if exists (select 1 from public.closed_dates where closed_on = v_now::date) then return 'closed_today'; end if;

  select * into h from public.opening_hours where weekday = extract(dow from v_now)::smallint;
  if not found or h.is_closed then return 'closed_today'; end if;
  if v_now::time < h.opens_at then return 'not_open_yet'; end if;
  if v_now::time > h.closes_at - make_interval(mins => s.order_cutoff_minutes) then
    return 'kitchen_closed';
  end if;
  return null;
end $$;

-- Slot list for one date and party size. Never reveals capacity numbers, only yes or no.
create or replace function public.get_available_slots(p_date date, p_guests int)
returns table (slot_time time, available boolean)
language plpgsql stable security definer set search_path = '' as $$
declare
  s     public.restaurant_settings%rowtype;
  h     public.opening_hours%rowtype;
  v_cap int;
begin
  select * into s from public.restaurant_settings where id = 1;
  select covers_per_slot into v_cap from public.restaurant_settings_private where id = 1;
  select * into h from public.opening_hours where weekday = extract(dow from p_date)::smallint;
  if not found or h.is_closed then return; end if;

  return query
  with slots as (
    select gs::time as t
    from generate_series(
      p_date + h.opens_at,
      p_date + h.closes_at - make_interval(mins => s.reservation_cutoff_minutes),
      make_interval(mins => s.slot_minutes)
    ) gs
  ),
  booked as (
    select r.slot_time, sum(r.guests)::int as covers
    from public.reservations r
    where r.reservation_date = p_date and r.status in ('pending', 'confirmed')
    group by r.slot_time
  )
  select sl.t,
         public.slot_problem(p_date, sl.t) is null
         and p_guests between 1 and s.max_online_party_size
         and coalesce(b.covers, 0) + p_guests <= v_cap
  from slots sl
  left join booked b on b.slot_time = sl.t
  order by sl.t;
end $$;

-- ===========================================================================
-- Reservations
-- ===========================================================================

-- Creates a booking REQUEST (always Pending). Capacity is checked inside a lock
-- per date and slot, so two people pressing Submit at the same moment cannot
-- both take the last seats.
create or replace function public.create_reservation(
  p_date             date,
  p_slot             time,
  p_guests           int,
  p_name             text,
  p_email            text,
  p_phone            text,
  p_occasion         public.reservation_occasion default 'none',
  p_requests         text default null,
  p_experience_slug  text default null,
  p_idempotency_key  uuid default null
)
returns table (
  reservation_id       uuid,
  ref_no               text,
  track_token          text,
  deposit_required     boolean,
  deposit_amount_kobo  int,
  is_duplicate         boolean
)
language plpgsql volatile security definer set search_path = '' as $$
declare
  s         public.restaurant_settings%rowtype;
  v_cap     int;
  v_problem text;
  v_exp     public.experiences%rowtype;
  v_taken   int;
  v_deposit int := 0;
  v_token   text := public.new_token();
  v_row     public.reservations%rowtype;
begin
  if p_idempotency_key is null then raise exception 'idempotency_key_required'; end if;

  select * into v_row from public.reservations r where r.idempotency_key = p_idempotency_key;
  if found then
    return query select v_row.id, v_row.ref_no, null::text, v_row.deposit_required, v_row.deposit_amount_kobo, true;
    return;
  end if;

  select * into s from public.restaurant_settings where id = 1;
  select covers_per_slot into v_cap from public.restaurant_settings_private where id = 1;

  if coalesce(char_length(trim(p_name)), 0) < 2 then raise exception 'invalid_name'; end if;
  if p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if coalesce(char_length(regexp_replace(p_phone, '\D', '', 'g')), 0) < 10 then raise exception 'invalid_phone'; end if;
  if p_guests < 1 or p_guests > s.max_online_party_size then raise exception 'party_size_not_allowed'; end if;
  if char_length(coalesce(p_requests, '')) > 1000 then raise exception 'requests_too_long'; end if;

  v_problem := public.slot_problem(p_date, p_slot);
  if v_problem is not null then raise exception '%', v_problem; end if;

  if p_experience_slug is not null then
    select * into v_exp from public.experiences e where e.slug = p_experience_slug and e.is_published;
    if not found then raise exception 'experience_not_found'; end if;
  end if;

  if v_exp.requires_deposit then
    v_deposit := s.deposit_private_dining_kobo;
  end if;
  if p_guests >= s.large_party_threshold then
    v_deposit := greatest(v_deposit, s.deposit_large_party_kobo);
  end if;

  -- Serialize bookings for this exact date and slot until this transaction ends.
  perform pg_advisory_xact_lock(hashtextextended('rsv:' || p_date::text || ' ' || p_slot::text, 0));

  select coalesce(sum(r.guests), 0) into v_taken
  from public.reservations r
  where r.reservation_date = p_date and r.slot_time = p_slot and r.status in ('pending', 'confirmed');

  if v_taken + p_guests > v_cap then raise exception 'slot_full'; end if;

  insert into public.reservations (
    user_id, experience_id, name, email, phone, reservation_date, slot_time, guests,
    occasion, special_requests, deposit_required, deposit_amount_kobo,
    idempotency_key, track_token_hash
  ) values (
    auth.uid(), v_exp.id, trim(p_name), lower(trim(p_email)), trim(p_phone), p_date, p_slot, p_guests,
    coalesce(p_occasion, 'none'), nullif(trim(p_requests), ''), v_deposit > 0, v_deposit,
    p_idempotency_key, public.hash_token(v_token)
  )
  on conflict (idempotency_key) do nothing
  returning * into v_row;

  if v_row.id is null then
    select * into v_row from public.reservations r where r.idempotency_key = p_idempotency_key;
    return query select v_row.id, v_row.ref_no, null::text, v_row.deposit_required, v_row.deposit_amount_kobo, true;
    return;
  end if;

  return query select v_row.id, v_row.ref_no, v_token, v_row.deposit_required, v_row.deposit_amount_kobo, false;
end $$;

-- Status flow and refund protection for reservations.
create or replace function public.guard_reservation_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    if not (
      (old.status = 'pending'   and new.status in ('confirmed', 'cancelled')) or
      (old.status = 'confirmed' and new.status in ('completed', 'cancelled'))
    ) then
      raise exception 'invalid_reservation_transition: % to %', old.status, new.status;
    end if;
  end if;

  -- Permission check runs on what the caller asked for, before any automatic step below.
  if (new.deposit_refund_status is distinct from old.deposit_refund_status
      or new.deposit_refunded_at is distinct from old.deposit_refunded_at)
     and not public.is_trusted_context() and not public.is_admin() then
    raise exception 'refund_admin_only' using errcode = '42501';
  end if;

  -- A paid deposit on a cancelled booking goes into the refund queue automatically.
  if new.status = 'cancelled' and old.status <> 'cancelled'
     and old.deposit_payment_status = 'paid' and new.deposit_refund_status = 'not_applicable' then
    new.deposit_refund_status := 'pending';
  end if;

  if new.deposit_refund_status = 'refunded' and old.deposit_refund_status <> 'refunded' then
    new.deposit_refunded_at := coalesce(new.deposit_refunded_at, now());
  end if;
  return new;
end $$;

create trigger trg_reservations_guard before update on public.reservations
  for each row execute function public.guard_reservation_update();

-- ===========================================================================
-- Orders
-- ===========================================================================

-- Creates an order with prices read from the database, never from the browser.
-- p_items: [{"menu_item_id": "...", "qty": 2}, ...]
create or replace function public.create_order(
  p_items            jsonb,
  p_fulfilment       public.fulfilment_type,
  p_zone_id          uuid,
  p_name             text,
  p_email            text,
  p_phone            text,
  p_address          text,
  p_address_notes    text,
  p_payment_method   public.payment_method,
  p_notes            text,
  p_idempotency_key  uuid
)
returns table (
  order_id      uuid,
  order_no      text,
  total_kobo    int,
  track_token   text,
  is_duplicate  boolean
)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_problem  text;
  v_fee      int := 0;
  v_subtotal int := 0;
  v_token    text := public.new_token();
  v_order    public.orders%rowtype;
  v_line     record;
  v_lines    int;
  v_cart     jsonb;
begin
  if p_idempotency_key is null then raise exception 'idempotency_key_required'; end if;

  select * into v_order from public.orders o where o.idempotency_key = p_idempotency_key;
  if found then
    return query select v_order.id, v_order.order_no, v_order.total_kobo, null::text, true;
    return;
  end if;

  v_problem := public.ordering_problem();
  if v_problem is not null then raise exception '%', v_problem; end if;

  if coalesce(char_length(trim(p_name)), 0) < 2 then raise exception 'invalid_name'; end if;
  if p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if coalesce(char_length(regexp_replace(p_phone, '\D', '', 'g')), 0) < 10 then raise exception 'invalid_phone'; end if;

  if jsonb_typeof(p_items) <> 'array' then raise exception 'invalid_items'; end if;
  v_lines := jsonb_array_length(p_items);
  if v_lines = 0 or v_lines > 30 then raise exception 'invalid_items'; end if;

  -- Merge duplicate lines, then price every line from menu_items (never from the browser).
  select coalesce(jsonb_agg(jsonb_build_object('menu_item_id', id, 'qty', qty)), '[]'::jsonb)
    into v_cart
  from (
    select (x ->> 'menu_item_id')::uuid as id, sum((x ->> 'qty')::int)::int as qty
    from jsonb_array_elements(p_items) x
    group by 1
  ) merged;

  if exists (
    select 1 from jsonb_to_recordset(v_cart) as c(menu_item_id uuid, qty int)
    where c.menu_item_id is null or c.qty is null or c.qty < 1 or c.qty > 50
  ) then
    raise exception 'invalid_quantity';
  end if;

  if exists (
    select 1 from jsonb_to_recordset(v_cart) as c(menu_item_id uuid, qty int)
    left join public.menu_items m on m.id = c.menu_item_id
    left join public.menu_categories mc on mc.id = m.category_id
    where m.id is null or not m.is_available or not mc.is_active
  ) then
    raise exception 'item_unavailable';
  end if;

  select sum(m.price_kobo * c.qty)::int into v_subtotal
  from jsonb_to_recordset(v_cart) as c(menu_item_id uuid, qty int)
  join public.menu_items m on m.id = c.menu_item_id;

  if p_fulfilment = 'delivery' then
    if coalesce(char_length(trim(p_address)), 0) < 5 then raise exception 'address_required'; end if;
    select z.fee_kobo into v_fee from public.delivery_zones z where z.id = p_zone_id and z.is_active;
    if not found then raise exception 'zone_not_supported'; end if;
  end if;

  insert into public.orders (
    user_id, customer_name, email, phone, fulfilment, zone_id, address_line, address_notes,
    subtotal_kobo, delivery_fee_kobo, total_kobo, payment_method, notes,
    idempotency_key, track_token_hash
  ) values (
    auth.uid(), trim(p_name), lower(trim(p_email)), trim(p_phone), p_fulfilment,
    case when p_fulfilment = 'delivery' then p_zone_id end,
    case when p_fulfilment = 'delivery' then trim(p_address) end,
    nullif(trim(p_address_notes), ''),
    v_subtotal, v_fee, v_subtotal + v_fee, p_payment_method, nullif(trim(p_notes), ''),
    p_idempotency_key, public.hash_token(v_token)
  )
  on conflict (idempotency_key) do nothing
  returning * into v_order;

  if v_order.id is null then
    select * into v_order from public.orders o where o.idempotency_key = p_idempotency_key;
    return query select v_order.id, v_order.order_no, v_order.total_kobo, null::text, true;
    return;
  end if;

  for v_line in
    select c.menu_item_id, c.qty, m.name, m.price_kobo
    from jsonb_to_recordset(v_cart) as c(menu_item_id uuid, qty int)
    join public.menu_items m on m.id = c.menu_item_id
  loop
    insert into public.order_items (order_id, menu_item_id, name_snapshot, unit_price_kobo, qty)
    values (v_order.id, v_line.menu_item_id, v_line.name, v_line.price_kobo, v_line.qty);
  end loop;

  return query select v_order.id, v_order.order_no, v_order.total_kobo, v_token, false;
end $$;

-- Second line of defence: no order line can ever reference an unavailable dish.
create or replace function public.guard_order_item_insert()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (
    select 1 from public.menu_items m where m.id = new.menu_item_id and m.is_available
  ) then
    raise exception 'item_unavailable';
  end if;
  return new;
end $$;

create trigger trg_order_items_guard before insert on public.order_items
  for each row execute function public.guard_order_item_insert();

-- Kitchen flow, plus the staff rule: staff may only claim an order for themselves.
create or replace function public.guard_order_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    if not (
      (old.status = 'pending'   and new.status in ('confirmed', 'cancelled')) or
      (old.status = 'confirmed' and new.status in ('preparing', 'cancelled')) or
      (old.status = 'preparing' and new.status in ('ready', 'cancelled'))     or
      (old.status = 'ready'     and new.status in ('delivered', 'cancelled'))
    ) then
      raise exception 'invalid_order_transition: % to %', old.status, new.status;
    end if;
  end if;

  if new.assigned_to is distinct from old.assigned_to
     and not public.is_trusted_context() and not public.is_admin() then
    if not (old.assigned_to is null and new.assigned_to = auth.uid()) then
      raise exception 'staff_can_only_claim_for_self' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create trigger trg_orders_guard before update on public.orders
  for each row execute function public.guard_order_update();

-- ===========================================================================
-- Payments (called only by server code holding the service role key)
-- ===========================================================================

-- Logs a Paystack event once. Returns false if it was already processed.
create or replace function public.record_payment_event(
  p_id text, p_reference text, p_event text, p_amount_kobo int, p_payload jsonb
)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  insert into public.payment_events (id, reference, event, amount_kobo, payload)
  values (p_id, p_reference, p_event, p_amount_kobo, p_payload)
  on conflict (id) do nothing;
  return found;
end $$;

create or replace function public.attach_order_payment(p_order_id uuid, p_reference text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.orders
     set paystack_ref = p_reference, payment_status = 'pending'
   where id = p_order_id and payment_method = 'paystack'
     and payment_status in ('unpaid', 'failed', 'pending') and status = 'pending';
  if not found then raise exception 'order_not_payable'; end if;
end $$;

-- Marks paid only when the amount Paystack verified matches the stored total exactly.
create or replace function public.mark_order_paid(p_reference text, p_amount_kobo int)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where paystack_ref = p_reference for update;
  if not found then raise exception 'order_not_found'; end if;
  if v_order.payment_status = 'paid' then return v_order.id; end if;
  if p_amount_kobo <> v_order.total_kobo then raise exception 'amount_mismatch'; end if;

  update public.orders set payment_status = 'paid', paid_at = now() where id = v_order.id;
  return v_order.id;
end $$;

create or replace function public.attach_deposit_payment(p_reservation_id uuid, p_reference text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.reservations
     set deposit_paystack_ref = p_reference, deposit_payment_status = 'pending'
   where id = p_reservation_id and deposit_required
     and deposit_payment_status in ('unpaid', 'failed', 'pending') and status = 'pending';
  if not found then raise exception 'deposit_not_payable'; end if;
end $$;

create or replace function public.mark_deposit_paid(p_reference text, p_amount_kobo int)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  v_res public.reservations%rowtype;
begin
  select * into v_res from public.reservations where deposit_paystack_ref = p_reference for update;
  if not found then raise exception 'reservation_not_found'; end if;
  if v_res.deposit_payment_status = 'paid' then return v_res.id; end if;
  if p_amount_kobo <> v_res.deposit_amount_kobo then raise exception 'amount_mismatch'; end if;

  update public.reservations
     set deposit_payment_status = 'paid', deposit_paid_at = now()
   where id = v_res.id;
  return v_res.id;
end $$;

-- ===========================================================================
-- Guest tracking (server-only; the raw token is hashed before comparing)
-- ===========================================================================
create or replace function public.get_order_by_token(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id, 'order_no', o.order_no, 'status', o.status, 'fulfilment', o.fulfilment,
    'payment_method', o.payment_method, 'payment_status', o.payment_status,
    'subtotal_kobo', o.subtotal_kobo, 'delivery_fee_kobo', o.delivery_fee_kobo,
    'total_kobo', o.total_kobo, 'customer_name', o.customer_name, 'email', o.email,
    'zone', z.name, 'created_at', o.created_at, 'updated_at', o.updated_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', i.name_snapshot, 'qty', i.qty,
        'unit_price_kobo', i.unit_price_kobo, 'line_total_kobo', i.line_total_kobo))
      from public.order_items i where i.order_id = o.id), '[]'::jsonb)
  )
  from public.orders o
  left join public.delivery_zones z on z.id = o.zone_id
  where o.track_token_hash = public.hash_token(p_token);
$$;

create or replace function public.get_reservation_by_token(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id, 'ref_no', r.ref_no, 'status', r.status, 'name', r.name, 'email', r.email,
    'reservation_date', r.reservation_date, 'slot_time', r.slot_time, 'guests', r.guests,
    'occasion', r.occasion, 'experience', e.title,
    'deposit_required', r.deposit_required, 'deposit_amount_kobo', r.deposit_amount_kobo,
    'deposit_payment_status', r.deposit_payment_status,
    'deposit_refund_status', r.deposit_refund_status, 'created_at', r.created_at
  )
  from public.reservations r
  left join public.experiences e on e.id = r.experience_id
  where r.track_token_hash = public.hash_token(p_token);
$$;

-- ===========================================================================
-- In-app notifications for signed-in customers
-- ===========================================================================
create or replace function public.notify_order_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is not null and new.status is distinct from old.status then
    insert into public.notifications (user_id, title, body, link)
    values (
      new.user_id,
      'Order ' || new.order_no || ' updated',
      'Your order is now ' || replace(new.status::text, '_', ' ') || '.',
      '/account/orders/' || new.id
    );
  end if;
  return new;
end $$;

create trigger trg_orders_notify after update of status on public.orders
  for each row execute function public.notify_order_status();

create or replace function public.notify_reservation_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is not null and new.status is distinct from old.status then
    insert into public.notifications (user_id, title, body, link)
    values (
      new.user_id,
      'Reservation ' || new.ref_no || ' ' || new.status::text,
      'Your table request for ' || to_char(new.reservation_date, 'Dy DD Mon') || ' is now ' || new.status::text || '.',
      '/account/reservations/' || new.id
    );
  end if;
  return new;
end $$;

create trigger trg_reservations_notify after update of status on public.reservations
  for each row execute function public.notify_reservation_status();

-- ===========================================================================
-- Admin dashboard summary (admin only, checked inside)
-- ===========================================================================
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := public.restaurant_now()::date;
begin
  if not public.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  return jsonb_build_object(
    'total_orders',     (select count(*) from public.orders),
    'pending_orders',   (select count(*) from public.orders where status = 'pending'),
    'confirmed_reservations', (select count(*) from public.reservations
                                where status = 'confirmed' and reservation_date >= v_today),
    'total_customers',  (select count(*) from public.profiles where role = 'customer'),
    'revenue_today_kobo', (select coalesce(sum(total_kobo), 0) from public.orders
                           where status <> 'cancelled'
                             and (payment_status = 'paid' or status = 'delivered')
                             and (created_at at time zone 'Africa/Lagos')::date = v_today),
    'revenue_30d_kobo', (select coalesce(sum(total_kobo), 0) from public.orders
                         where status <> 'cancelled'
                           and (payment_status = 'paid' or status = 'delivered')
                           and created_at >= now() - interval '30 days')
  );
end $$;
