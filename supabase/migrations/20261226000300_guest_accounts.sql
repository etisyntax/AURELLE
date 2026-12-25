-- AURÉLLE / AUR-WEB-001
-- 15. Guest accounts
-- Bookings and orders made before someone registered are linked to their account
-- once they confirm that email address (confirming proves they own the inbox).
-- Guests can cancel their own booking until 2 hours before, and an order until
-- the kitchen accepts it.

create or replace function public.claim_guest_history(p_user uuid, p_email text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.reservations set user_id = p_user where user_id is null and email = lower(p_email);
  update public.orders       set user_id = p_user where user_id is null and email = lower(p_email);
end $$;

revoke all on function public.claim_guest_history(uuid, text) from public, anon, authenticated;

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
    perform public.claim_guest_history(new.id, new.email);
  end if;
  return new;
end $$;

create or replace function public.handle_user_confirmed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    perform public.apply_staff_invite(new.id, new.email);
    perform public.claim_guest_history(new.id, new.email);
  end if;
  return new;
end $$;

-- Link history for accounts that were confirmed before this migration.
do $$
declare u record;
begin
  for u in select id, email from auth.users where email_confirmed_at is not null loop
    perform public.claim_guest_history(u.id, u.email);
  end loop;
end $$;

-- A guest cancels their own booking. Not within 2 hours of the table.
create or replace function public.cancel_my_reservation(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v public.reservations%rowtype;
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode = '42501'; end if;
  select * into v from public.reservations where id = p_id and user_id = auth.uid() for update;
  if not found then raise exception 'booking_not_found'; end if;
  if v.status not in ('pending', 'confirmed') then raise exception 'booking_not_open'; end if;
  if (v.reservation_date + v.slot_time) < public.restaurant_now() + interval '2 hours' then
    raise exception 'too_late_to_cancel';
  end if;
  update public.reservations
     set status = 'cancelled',
         staff_notes = concat_ws(E'\n', staff_notes, 'Cancelled by the guest online.')
   where id = p_id;
end $$;

-- A guest cancels their own order while it's still waiting for the kitchen.
create or replace function public.cancel_my_order(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v public.orders%rowtype;
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode = '42501'; end if;
  select * into v from public.orders where id = p_id and user_id = auth.uid() for update;
  if not found then raise exception 'order_not_found'; end if;
  if v.status <> 'pending' then raise exception 'order_already_accepted'; end if;
  update public.orders set status = 'cancelled', cancel_reason = 'Cancelled by the guest online' where id = p_id;
end $$;

revoke all on function public.cancel_my_reservation(uuid), public.cancel_my_order(uuid) from public;
grant execute on function public.cancel_my_reservation(uuid), public.cancel_my_order(uuid) to authenticated;
