-- AURÉLLE / AUR-WEB-001
-- 11. Bookings belong to a branch
-- Each city now has its own tables. A booking records its branch, and
-- capacity (covers per slot, still private) is counted per branch, so a full
-- 19:00 in Lagos says nothing about 19:00 in Abuja.
-- The branch argument comes last with a default, so older callers keep working
-- and land on the first branch.

alter table public.reservations
  add column branch_id uuid references public.branches (id) on delete restrict;

-- Existing bookings (made before branches existed) go to the first branch.
update public.reservations
set branch_id = (select id from public.branches order by sort_order limit 1)
where branch_id is null;

alter table public.reservations alter column branch_id set not null;

create index reservations_branch_slot on public.reservations (branch_id, reservation_date, slot_time)
  where status in ('pending', 'confirmed');

-- Picks the branch by slug; null means the first active branch.
create or replace function public.resolve_branch(p_slug text)
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v_id uuid;
begin
  if p_slug is null then
    select id into v_id from public.branches where is_active order by sort_order limit 1;
  else
    select id into v_id from public.branches where slug = p_slug and is_active;
  end if;
  if v_id is null then raise exception 'branch_not_found'; end if;
  return v_id;
end $$;
revoke all on function public.resolve_branch(text) from public, anon, authenticated;

-- Replace the two booking entry points with branch-aware versions.
drop function public.get_available_slots(date, int);
drop function public.create_reservation(date, time, int, text, text, text, public.reservation_occasion, text, text, uuid);

create function public.get_available_slots(p_date date, p_guests int, p_branch text default null)
returns table (slot_time time, available boolean)
language plpgsql stable security definer set search_path = '' as $$
declare
  s        public.restaurant_settings%rowtype;
  h        public.opening_hours%rowtype;
  v_cap    int;
  v_branch uuid := public.resolve_branch(p_branch);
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
    where r.reservation_date = p_date and r.branch_id = v_branch and r.status in ('pending', 'confirmed')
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

create function public.create_reservation(
  p_date             date,
  p_slot             time,
  p_guests           int,
  p_name             text,
  p_email            text,
  p_phone            text,
  p_occasion         public.reservation_occasion default 'none',
  p_requests         text default null,
  p_experience_slug  text default null,
  p_idempotency_key  uuid default null,
  p_branch           text default null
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
  v_branch  uuid;
begin
  if p_idempotency_key is null then raise exception 'idempotency_key_required'; end if;

  select * into v_row from public.reservations r where r.idempotency_key = p_idempotency_key;
  if found then
    return query select v_row.id, v_row.ref_no, null::text, v_row.deposit_required, v_row.deposit_amount_kobo, true;
    return;
  end if;

  v_branch := public.resolve_branch(p_branch);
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

  -- Serialize bookings for this branch, date and slot until this transaction ends.
  perform pg_advisory_xact_lock(hashtextextended('rsv:' || v_branch::text || ' ' || p_date::text || ' ' || p_slot::text, 0));

  select coalesce(sum(r.guests), 0) into v_taken
  from public.reservations r
  where r.branch_id = v_branch and r.reservation_date = p_date and r.slot_time = p_slot
    and r.status in ('pending', 'confirmed');

  if v_taken + p_guests > v_cap then raise exception 'slot_full'; end if;

  insert into public.reservations (
    user_id, branch_id, experience_id, name, email, phone, reservation_date, slot_time, guests,
    occasion, special_requests, deposit_required, deposit_amount_kobo,
    idempotency_key, track_token_hash
  ) values (
    auth.uid(), v_branch, v_exp.id, trim(p_name), lower(trim(p_email)), trim(p_phone), p_date, p_slot, p_guests,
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

revoke all on function public.get_available_slots(date, int, text) from public;
revoke all on function public.create_reservation(date, time, int, text, text, text, public.reservation_occasion, text, text, uuid, text) from public;
grant execute on function public.get_available_slots(date, int, text) to anon, authenticated;
grant execute on function public.create_reservation(date, time, int, text, text, text, public.reservation_occasion, text, text, uuid, text) to anon, authenticated;

-- The tracking page now shows which branch the booking is for.
create or replace function public.get_reservation_by_token(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id, 'ref_no', r.ref_no, 'status', r.status, 'name', r.name, 'email', r.email,
    'reservation_date', r.reservation_date, 'slot_time', r.slot_time, 'guests', r.guests,
    'occasion', r.occasion, 'experience', e.title,
    'branch_city', b.city, 'branch_street', b.street, 'branch_area', b.area, 'branch_phone', b.phone,
    'deposit_required', r.deposit_required, 'deposit_amount_kobo', r.deposit_amount_kobo,
    'deposit_payment_status', r.deposit_payment_status,
    'deposit_refund_status', r.deposit_refund_status, 'created_at', r.created_at
  )
  from public.reservations r
  join public.branches b on b.id = r.branch_id
  left join public.experiences e on e.id = r.experience_id
  where r.track_token_hash = public.hash_token(p_token);
$$;
