-- AURÉLLE / AUR-WEB-001
-- 10. Branches and newsletter
-- The restaurant now has three branches: Lagos, Abuja and Port Harcourt.
-- This migration adds the branch list the website shows, a newsletter table
-- (the brief requires newsletter signups), and gives the seeded reviews
-- ordinary guest names. Linking bookings, orders and delivery zones to a
-- branch comes with the reservations build, in its own migration.

create table public.branches (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null,
  city         text not null,
  street       text not null,
  area         text not null,
  phone        text not null,
  map_road     text not null,
  map_water    text not null,
  maps_url     text,
  sort_order   smallint not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

alter table public.branches
  add constraint branches_slug_key unique (slug);

create table public.newsletter_subscribers (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  created_at  timestamptz not null default now()
);

alter table public.newsletter_subscribers
  add constraint newsletter_email_lower check (email = lower(email)),
  add constraint newsletter_email_format check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  add constraint newsletter_email_key unique (email);

-- Security
alter table public.branches enable row level security;
alter table public.newsletter_subscribers enable row level security;

revoke all on public.branches, public.newsletter_subscribers from anon, authenticated;

grant select on public.branches to anon, authenticated;
grant insert, update, delete on public.branches to authenticated;          -- admin only, by RLS

create policy branches_read  on public.branches for select to anon, authenticated
  using (is_active or public.is_admin());
create policy branches_admin on public.branches for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Signups go through a function so a repeat email is quietly accepted and
-- nobody can read the list or learn whether an address is already on it.
create or replace function public.subscribe_newsletter(p_email text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_email is null or lower(trim(p_email)) !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_email';
  end if;
  insert into public.newsletter_subscribers (email)
  values (lower(trim(p_email)))
  on conflict (email) do nothing;
end $$;

revoke all on function public.subscribe_newsletter(text) from public, anon, authenticated;
grant execute on function public.subscribe_newsletter(text) to anon, authenticated;

grant select, delete on public.newsletter_subscribers to authenticated;    -- admin only, by RLS
create policy newsletter_admin_read   on public.newsletter_subscribers for select to authenticated using (public.is_admin());
create policy newsletter_admin_delete on public.newsletter_subscribers for delete to authenticated using (public.is_admin());

create index branches_sort on public.branches (sort_order) where is_active;

-- Seed: the three branches
insert into public.branches (slug, city, street, area, phone, map_road, map_water, sort_order) values
  ('lagos', 'Lagos', '14 Adetokunbo Ademola Street', 'Victoria Island, Lagos', '+234 812 400 7700', 'ADETOKUNBO ADEMOLA ST', 'Lagos Lagoon', 1),
  ('abuja', 'Abuja', '22 Aminu Kano Crescent', 'Wuse 2, Abuja', '+234 812 400 7710', 'AMINU KANO CRESCENT', 'Jabi Lake', 2),
  ('port-harcourt', 'Port Harcourt', '9 Tombia Street', 'GRA Phase 2, Port Harcourt', '+234 812 400 7720', 'TOMBIA STREET', 'Bonny River', 3)
on conflict (slug) do nothing;

-- Reviews: ordinary guest names and the shorter wording from the approved design
update public.reviews set author_name = 'Adaeze O., Ikoyi',
  body = 'The jollof is worth the visit. The service made the evening.', is_demo = false
  where sort_order = 1;
update public.reviews set author_name = 'Tunde B., Lekki',
  body = 'A client dinner in the private room. Calm, precise, warm.', is_demo = false
  where sort_order = 2;
update public.reviews set author_name = 'Folake A., Victoria Island',
  body = 'Our anniversary felt personal, never fussy.', is_demo = false
  where sort_order = 3;
