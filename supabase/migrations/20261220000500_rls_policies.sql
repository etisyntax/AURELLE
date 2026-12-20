-- AURÉLLE / AUR-WEB-001
-- 05. Row Level Security, privileges and Realtime
-- Two layers work together:
--   1. Privileges decide WHICH COLUMNS a role may write at all.
--   2. RLS policies decide WHICH ROWS a role may see or change.
-- Supabase grants anon and authenticated full table privileges by default,
-- so we start by taking those away and granting back only what each role needs.

-- ---------------------------------------------------------------------------
-- Turn RLS on everywhere
-- ---------------------------------------------------------------------------
alter table public.profiles                     enable row level security;
alter table public.staff_invites                enable row level security;
alter table public.restaurant_settings          enable row level security;
alter table public.restaurant_settings_private  enable row level security;
alter table public.opening_hours                enable row level security;
alter table public.closed_dates                 enable row level security;
alter table public.delivery_zones               enable row level security;
alter table public.menu_categories              enable row level security;
alter table public.menu_items                   enable row level security;
alter table public.orders                       enable row level security;
alter table public.order_items                  enable row level security;
alter table public.experiences                  enable row level security;
alter table public.reservations                 enable row level security;
alter table public.enquiries                    enable row level security;
alter table public.reviews                      enable row level security;
alter table public.notifications                enable row level security;
alter table public.payment_events               enable row level security;

-- ---------------------------------------------------------------------------
-- Privileges: start from nothing
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

-- Public reading (rows still filtered by RLS below)
grant select on public.restaurant_settings, public.opening_hours, public.closed_dates,
                public.delivery_zones, public.menu_categories, public.menu_items,
                public.experiences, public.reviews
  to anon, authenticated;

-- Contact form: anyone may insert a message, nobody but admins may read it.
grant insert (experience_id, name, email, phone, subject, message, preferred_date, guests)
  on public.enquiries to anon, authenticated;

-- Signed-in users
grant select on public.profiles, public.orders, public.order_items, public.reservations,
                public.notifications
  to authenticated;
grant update (full_name, phone, role) on public.profiles to authenticated;   -- role guarded by trigger
grant update (is_read) on public.notifications to authenticated;

-- Staff and admin write paths (rows limited by RLS, columns limited here)
grant update (status, assigned_to, notes, cancel_reason) on public.orders to authenticated;
grant update (status, staff_notes, deposit_refund_status, deposit_refunded_at)
  on public.reservations to authenticated;                                    -- refund columns guarded by trigger

-- Admin-only tables (RLS restricts rows to admins)
grant select, insert, update, delete on public.menu_categories, public.menu_items,
  public.delivery_zones, public.experiences, public.reviews, public.opening_hours,
  public.closed_dates, public.staff_invites
  to authenticated;
grant update on public.restaurant_settings to authenticated;
grant select, update on public.restaurant_settings_private to authenticated;
grant select, update (is_read), delete on public.enquiries to authenticated;

-- payment_events: no grants at all. Only the service role touches it.

-- ---------------------------------------------------------------------------
-- Function access
-- ---------------------------------------------------------------------------
-- Public booking and ordering entry points. They read auth.uid() themselves,
-- so a guest gets user_id = null and a signed-in customer gets their own id.
grant execute on function public.get_available_slots(date, int) to anon, authenticated;
grant execute on function public.create_reservation(
  date, time, int, text, text, text, public.reservation_occasion, text, text, uuid) to anon, authenticated;
grant execute on function public.create_order(
  jsonb, public.fulfilment_type, uuid, text, text, text, text, text, public.payment_method, text, uuid)
  to anon, authenticated;
grant execute on function public.ordering_problem() to anon, authenticated;
grant execute on function public.slot_problem(date, time) to anon, authenticated;

-- Helpers used inside RLS policies
grant execute on function public.is_admin(), public.is_staff_or_admin(), public.current_app_role(),
  public.is_trusted_context(), public.restaurant_now()
  to anon, authenticated;

grant execute on function public.admin_overview() to authenticated;          -- checks is_admin() inside

-- Server-only: payments and guest tracking (service role key, never the browser)
grant execute on function public.record_payment_event(text, text, text, int, jsonb),
  public.attach_order_payment(uuid, text), public.mark_order_paid(text, int),
  public.attach_deposit_payment(uuid, text), public.mark_deposit_paid(text, int),
  public.get_order_by_token(text), public.get_reservation_by_token(text)
  to service_role;

-- ---------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------

-- profiles
create policy profiles_select_own   on public.profiles for select to authenticated
  using (id = auth.uid());
create policy profiles_select_staff on public.profiles for select to authenticated
  using (public.is_staff_or_admin());
create policy profiles_update_own   on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_update_admin on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- staff_invites
create policy staff_invites_admin on public.staff_invites for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- settings, hours, closures, zones (public read, admin write)
create policy settings_read          on public.restaurant_settings for select to anon, authenticated using (true);
create policy settings_admin_update  on public.restaurant_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy settings_private_admin on public.restaurant_settings_private for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy hours_read   on public.opening_hours for select to anon, authenticated using (true);
create policy hours_admin  on public.opening_hours for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy closed_read  on public.closed_dates for select to anon, authenticated using (true);
create policy closed_admin on public.closed_dates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy zones_read   on public.delivery_zones for select to anon, authenticated
  using (is_active or public.is_admin());
create policy zones_admin  on public.delivery_zones for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- menu (unavailable dishes stay visible, marked as unavailable, but cannot be ordered)
create policy categories_read  on public.menu_categories for select to anon, authenticated
  using (is_active or public.is_admin());
create policy categories_admin on public.menu_categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy items_read  on public.menu_items for select to anon, authenticated using (true);
create policy items_admin on public.menu_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- orders
create policy orders_select_own   on public.orders for select to authenticated
  using (user_id = auth.uid());
create policy orders_select_admin on public.orders for select to authenticated
  using (public.is_admin());
create policy orders_select_staff on public.orders for select to authenticated
  using (public.current_app_role() = 'staff' and (assigned_to = auth.uid() or assigned_to is null));
create policy orders_update_admin on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy orders_update_staff on public.orders for update to authenticated
  using (public.current_app_role() = 'staff' and (assigned_to = auth.uid() or assigned_to is null))
  with check (public.current_app_role() = 'staff' and assigned_to = auth.uid());

create policy order_items_select on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));   -- inherits orders RLS

-- reservations
create policy reservations_select_own   on public.reservations for select to authenticated
  using (user_id = auth.uid());
create policy reservations_select_staff on public.reservations for select to authenticated
  using (public.is_staff_or_admin());
create policy reservations_update_staff on public.reservations for update to authenticated
  using (public.is_staff_or_admin()) with check (public.is_staff_or_admin());

-- experiences
create policy experiences_read  on public.experiences for select to anon, authenticated
  using (is_published or public.is_admin());
create policy experiences_admin on public.experiences for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- enquiries
create policy enquiries_insert on public.enquiries for insert to anon, authenticated
  with check (is_read = false);
create policy enquiries_admin_read   on public.enquiries for select to authenticated using (public.is_admin());
create policy enquiries_admin_update on public.enquiries for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy enquiries_admin_delete on public.enquiries for delete to authenticated using (public.is_admin());

-- reviews
create policy reviews_read  on public.reviews for select to anon, authenticated
  using (is_approved or public.is_admin());
create policy reviews_admin on public.reviews for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- notifications
create policy notifications_own_read   on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_own_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Realtime: live status for signed-in customers and the dashboards.
-- Realtime respects RLS, so each person only receives rows they may see.
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.orders, public.reservations, public.notifications;

-- Future functions created by the migration owner are not executable by the API roles
-- until a later migration grants them on purpose.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
