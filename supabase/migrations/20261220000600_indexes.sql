-- AURÉLLE / AUR-WEB-001
-- 06. Indexes
-- Each index matches a query the app actually runs. Unique constraints from 03
-- already create their own indexes, so they are not repeated here.

-- Only one live invite per email at a time.
create unique index staff_invites_one_open_per_email
  on public.staff_invites (email)
  where accepted_at is null and revoked_at is null;

-- Menu page: items by category in display order
create index menu_items_category_sort on public.menu_items (category_id, sort_order);
create index menu_items_signature on public.menu_items (sort_order) where is_signature;

-- Customer history and dashboard queues
create index orders_user_created     on public.orders (user_id, created_at desc);
create index orders_status_created   on public.orders (status, created_at desc);
create index orders_assigned_status  on public.orders (assigned_to, status);
create index order_items_order       on public.order_items (order_id);

-- Capacity checks and the reservations board
create index reservations_slot_active
  on public.reservations (reservation_date, slot_time)
  where status in ('pending', 'confirmed');
create index reservations_user_date    on public.reservations (user_id, reservation_date desc);
create index reservations_status_date  on public.reservations (status, reservation_date);
create index reservations_refunds
  on public.reservations (deposit_refund_status)
  where deposit_refund_status = 'pending';

-- Inbox, notifications, payments log
create index enquiries_unread       on public.enquiries (created_at desc) where not is_read;
create index notifications_user     on public.notifications (user_id, is_read, created_at desc);
create index payment_events_ref     on public.payment_events (reference);

-- Foreign keys that are filtered or joined on
create index orders_zone            on public.orders (zone_id);
create index reservations_experience on public.reservations (experience_id);
