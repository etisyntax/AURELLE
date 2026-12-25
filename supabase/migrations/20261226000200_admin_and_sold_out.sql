-- AURÉLLE / AUR-WEB-001
-- 14. Sold out per kitchen, team management and the takings report
--
-- Sold out ("86"): a kitchen that runs out marks the dish sold out for ITS branch
-- only, for the rest of the day. It comes back by itself the next morning, the way
-- Square and Toast handle a same-day stock-out. Hiding a dish from the menu for
-- good stays an admin switch (menu_items.is_available).

-- ---------------------------------------------------------------------------
-- Sold out per kitchen
-- ---------------------------------------------------------------------------
create table public.menu_item_sold_out (
  menu_item_id  uuid not null references public.menu_items (id) on delete cascade,
  branch_id     uuid not null references public.branches (id) on delete cascade,
  sold_out_on   date not null,            -- the Lagos day it ran out; ignored from the next day
  marked_by     uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  primary key (menu_item_id, branch_id)
);

alter table public.menu_item_sold_out enable row level security;

-- Guests need to see what's sold out at their kitchen; who marked it stays private.
create policy sold_out_read on public.menu_item_sold_out for select to anon, authenticated using (true);
-- Supabase grants new tables to the API roles by default; take that back so
-- changes can only go through set_sold_out().
revoke all on public.menu_item_sold_out from anon, authenticated;
grant select (menu_item_id, branch_id, sold_out_on) on public.menu_item_sold_out to anon, authenticated;

create or replace function public.is_sold_out(p_item uuid, p_branch uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.menu_item_sold_out s
    where s.menu_item_id = p_item and s.branch_id = p_branch
      and s.sold_out_on = public.restaurant_now()::date
  );
$$;

-- Staff mark a dish sold out (or back) at their own kitchen. Staff with no fixed
-- kitchen, and admins, must say which kitchen.
create or replace function public.set_sold_out(p_item uuid, p_branch text, p_sold_out boolean)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  v_branch  uuid;
  v_own     uuid := public.staff_branch();
begin
  if not public.is_staff_or_admin() then
    raise exception 'staff_only' using errcode = '42501';
  end if;
  if p_sold_out is null then raise exception 'availability_required'; end if;

  select id into v_branch from public.branches where slug = p_branch and is_active;
  if v_branch is null then
    v_branch := case when public.current_app_role() = 'staff' then v_own end;
  end if;
  if v_branch is null then raise exception 'branch_not_found'; end if;

  if public.current_app_role() = 'staff' and v_own is not null and v_branch <> v_own then
    raise exception 'other_kitchen' using errcode = '42501';
  end if;
  if not exists (select 1 from public.menu_items where id = p_item) then
    raise exception 'item_not_found';
  end if;

  if p_sold_out then
    insert into public.menu_item_sold_out (menu_item_id, branch_id, sold_out_on, marked_by)
    values (p_item, v_branch, public.restaurant_now()::date, auth.uid())
    on conflict (menu_item_id, branch_id)
      do update set sold_out_on = excluded.sold_out_on, marked_by = excluded.marked_by, created_at = now();
  else
    delete from public.menu_item_sold_out where menu_item_id = p_item and branch_id = v_branch;
  end if;
  return p_sold_out;
end $$;

revoke all on function public.set_sold_out(uuid, text, boolean), public.is_sold_out(uuid, uuid) from public;
grant execute on function public.set_sold_out(uuid, text, boolean) to authenticated;
grant execute on function public.is_sold_out(uuid, uuid) to anon, authenticated;

-- An order can't include a dish its kitchen has sold out today. Checked as each
-- line is written, so it covers every way an order can be created.
create or replace function public.guard_order_item_sold_out()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_branch uuid;
begin
  select branch_id into v_branch from public.orders where id = new.order_id;
  if new.menu_item_id is not null and v_branch is not null and public.is_sold_out(new.menu_item_id, v_branch) then
    raise exception 'item_sold_out';
  end if;
  return new;
end $$;

create trigger trg_order_items_sold_out before insert on public.order_items
  for each row execute function public.guard_order_item_sold_out();

-- Taking a dish off the menu entirely is now an admin decision.
create or replace function public.set_item_availability(p_item uuid, p_available boolean)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  if p_available is null then raise exception 'availability_required'; end if;
  update public.menu_items set is_available = p_available where id = p_item;
  if not found then raise exception 'item_not_found'; end if;
  return p_available;
end $$;

-- ---------------------------------------------------------------------------
-- Team: invites, roles and kitchens (admin only)
-- ---------------------------------------------------------------------------
create or replace function public.admin_invite_staff(p_email text, p_role public.app_role, p_branch text)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email   text := lower(trim(p_email));
  v_branch  uuid;
  v_id      uuid;
  v_user    uuid;
begin
  if not public.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 200 then raise exception 'invalid_email'; end if;
  if p_role not in ('staff', 'admin') then raise exception 'invalid_role'; end if;
  if p_branch is not null and p_branch <> '' then
    select id into v_branch from public.branches where slug = p_branch;
    if v_branch is null then raise exception 'branch_not_found'; end if;
  end if;

  -- One live invite per email: a new one replaces any older one.
  update public.staff_invites set revoked_at = now()
   where email = v_email and accepted_at is null and revoked_at is null;

  insert into public.staff_invites (email, role, branch_id, invited_by, expires_at)
  values (v_email, p_role, case when p_role = 'staff' then v_branch end, auth.uid(), now() + interval '14 days')
  returning id into v_id;

  -- Already has a confirmed account? Apply it now instead of waiting for a sign-up.
  select u.id into v_user from auth.users u where lower(u.email) = v_email and u.email_confirmed_at is not null;
  if v_user is not null then
    perform public.apply_staff_invite(v_user, v_email);
  end if;
  return v_id;
end $$;

create or replace function public.admin_revoke_invite(p_invite uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  update public.staff_invites set revoked_at = now()
   where id = p_invite and accepted_at is null and revoked_at is null;
end $$;

-- Change someone's role or kitchen. Setting 'customer' removes their access.
create or replace function public.admin_update_member(p_user uuid, p_role public.app_role, p_branch text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_branch uuid;
begin
  if not public.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'cannot_change_own_role' using errcode = '42501'; end if;
  if p_branch is not null and p_branch <> '' then
    select id into v_branch from public.branches where slug = p_branch;
    if v_branch is null then raise exception 'branch_not_found'; end if;
  end if;
  update public.profiles
     set role = p_role,
         branch_id = case when p_role = 'staff' then v_branch end
   where id = p_user;
  if not found then raise exception 'member_not_found'; end if;
end $$;

revoke all on function public.admin_invite_staff(text, public.app_role, text),
  public.admin_revoke_invite(uuid), public.admin_update_member(uuid, public.app_role, text) from public;
grant execute on function public.admin_invite_staff(text, public.app_role, text),
  public.admin_revoke_invite(uuid), public.admin_update_member(uuid, public.app_role, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Takings report (admin only)
-- Money counts when it's actually taken: paid online, or delivered/collected.
-- ---------------------------------------------------------------------------
create or replace function public.admin_report(p_from date, p_to date, p_branch text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_branch uuid;
  v_out    jsonb;
begin
  if not public.is_admin() then raise exception 'admin_only' using errcode = '42501'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 370 then raise exception 'invalid_range'; end if;
  if p_branch is not null and p_branch <> '' then
    select id into v_branch from public.branches where slug = p_branch;
    if v_branch is null then raise exception 'branch_not_found'; end if;
  end if;

  with o as (
    select o.*, (o.created_at at time zone 'Africa/Lagos')::date as day,
           (o.status <> 'cancelled' and (o.payment_status = 'paid' or o.status = 'delivered')) as taken
    from public.orders o
    where (o.created_at at time zone 'Africa/Lagos')::date between p_from and p_to
      and (v_branch is null or o.branch_id = v_branch)
  ),
  r as (
    select * from public.reservations r
    where r.reservation_date between p_from and p_to
      and (v_branch is null or r.branch_id = v_branch)
  ),
  days as (select generate_series(p_from, p_to, interval '1 day')::date as day)
  select jsonb_build_object(
    'revenue_kobo',      coalesce((select sum(total_kobo) from o where taken), 0),
    'orders_taken',      (select count(*) from o where taken),
    'orders_open',       (select count(*) from o where status in ('pending', 'confirmed', 'preparing', 'ready')),
    'orders_cancelled',  (select count(*) from o where status = 'cancelled'),
    'delivery_share',    coalesce((select round(100.0 * count(*) filter (where fulfilment = 'delivery') / nullif(count(*), 0)) from o where taken), 0),
    'bookings',          (select count(*) from r where status in ('confirmed', 'completed', 'pending')),
    'covers',            coalesce((select sum(guests) from r where status in ('confirmed', 'completed', 'pending')), 0),
    'bookings_cancelled',(select count(*) from r where status = 'cancelled'),
    'by_day', (select coalesce(jsonb_agg(jsonb_build_object(
                 'day', d.day,
                 'revenue_kobo', coalesce((select sum(total_kobo) from o where o.day = d.day and taken), 0),
                 'orders', (select count(*) from o where o.day = d.day and taken),
                 'covers', coalesce((select sum(guests) from r where r.reservation_date = d.day and status in ('confirmed', 'completed', 'pending')), 0)
               ) order by d.day), '[]'::jsonb) from days d),
    'by_branch', (select coalesce(jsonb_agg(jsonb_build_object(
                 'city', b.city, 'slug', b.slug,
                 'revenue_kobo', coalesce((select sum(total_kobo) from o where o.branch_id = b.id and taken), 0),
                 'orders', (select count(*) from o where o.branch_id = b.id and taken),
                 'covers', coalesce((select sum(guests) from r where r.branch_id = b.id and status in ('confirmed', 'completed', 'pending')), 0)
               ) order by b.sort_order), '[]'::jsonb)
               from public.branches b where b.is_active and (v_branch is null or b.id = v_branch)),
    'top_dishes', (select coalesce(jsonb_agg(t order by t.qty desc, t.revenue_kobo desc), '[]'::jsonb) from (
                 select oi.name_snapshot as name, sum(oi.qty)::int as qty, sum(oi.line_total_kobo)::bigint as revenue_kobo
                 from public.order_items oi join o on o.id = oi.order_id
                 where o.taken
                 group by oi.name_snapshot
                 order by sum(oi.qty) desc, sum(oi.line_total_kobo) desc
                 limit 8) t)
  ) into v_out;
  return v_out;
end $$;

revoke all on function public.admin_report(date, date, text) from public;
grant execute on function public.admin_report(date, date, text) to authenticated;

-- Sold-out changes show up live on guest and staff screens.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'menu_item_sold_out') then
    alter publication supabase_realtime add table public.menu_item_sold_out;
  end if;
end $$;
