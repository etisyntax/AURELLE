-- AURÉLLE / AUR-WEB-001
-- 13. Staff belong to a branch
-- A staff member now works for one kitchen (Lagos, Abuja or Port Harcourt) and
-- sees and runs every booking and order there. A staff member with no branch set
-- covers all three, which suits a general manager. Admins always see everything.
-- Staff can also switch a dish off for the day without being able to change prices.

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists branch_id uuid references public.branches (id) on delete set null;
alter table public.staff_invites
  add column if not exists branch_id uuid references public.branches (id) on delete set null;

-- branch_id is NOT in the profiles column grant, so nobody can move themselves to
-- another kitchen from the browser. Only an admin function or the SQL editor sets it.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.staff_branch()
returns uuid language sql stable security definer set search_path = '' as $$
  select branch_id from public.profiles where id = auth.uid();
$$;

-- True when the caller is staff and may work on rows for this branch.
create or replace function public.staff_covers(p_branch uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select p.role = 'staff' and (p.branch_id is null or p.branch_id = p_branch)
    from public.profiles p where p.id = auth.uid()
  ), false);
$$;

revoke all on function public.staff_branch(), public.staff_covers(uuid) from public;
grant execute on function public.staff_branch(), public.staff_covers(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Invites carry the branch across on acceptance
-- ---------------------------------------------------------------------------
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

  update public.profiles
     set role = v_invite.role, branch_id = v_invite.branch_id
   where id = p_user_id;
  update public.staff_invites
     set accepted_at = now(), accepted_by = p_user_id
   where id = v_invite.id;
end $$;

-- ---------------------------------------------------------------------------
-- Orders: staff work every order in their branch
-- ---------------------------------------------------------------------------
drop policy if exists orders_select_staff on public.orders;
drop policy if exists orders_update_staff on public.orders;

create policy orders_select_staff on public.orders for select to authenticated
  using (public.staff_covers(branch_id));
create policy orders_update_staff on public.orders for update to authenticated
  using (public.staff_covers(branch_id))
  with check (public.staff_covers(branch_id));

-- The order guard still stops staff assigning an order to anyone but themselves,
-- and still enforces the status steps. branch_id is not in the update grant.

-- ---------------------------------------------------------------------------
-- Reservations: staff see and update bookings in their branch
-- ---------------------------------------------------------------------------
drop policy if exists reservations_select_staff on public.reservations;
drop policy if exists reservations_update_staff on public.reservations;

create policy reservations_select_staff on public.reservations for select to authenticated
  using (public.is_admin() or public.staff_covers(branch_id));
create policy reservations_update_staff on public.reservations for update to authenticated
  using (public.is_admin() or public.staff_covers(branch_id))
  with check (public.is_admin() or public.staff_covers(branch_id));

-- ---------------------------------------------------------------------------
-- Dish availability: staff may switch a dish on or off, and nothing else
-- ---------------------------------------------------------------------------
create or replace function public.set_item_availability(p_item uuid, p_available boolean)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.is_staff_or_admin() then
    raise exception 'staff_only' using errcode = '42501';
  end if;
  if p_available is null then
    raise exception 'availability_required';
  end if;
  update public.menu_items set is_available = p_available where id = p_item;
  if not found then
    raise exception 'item_not_found';
  end if;
  return p_available;
end $$;

revoke all on function public.set_item_availability(uuid, boolean) from public;
grant execute on function public.set_item_availability(uuid, boolean) to authenticated;

-- Menu switches show up live on staff screens.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'menu_items') then
    alter publication supabase_realtime add table public.menu_items;
  end if;
end $$;
