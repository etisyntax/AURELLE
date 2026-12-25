-- Behaviour tests for the AURÉLLE schema. Local harness only.
-- Each check raises an exception (and stops the run) if a rule is broken.
\set ON_ERROR_STOP 1
\set QUIET 1

create schema t;
grant usage on schema t to anon, authenticated, service_role;

create function t.expect_error(p_sql text, p_pattern text, p_label text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm ~* p_pattern then
      raise notice 'PASS  %', p_label;
      return;
    end if;
    raise exception 'FAIL  % (wrong error: %)', p_label, sqlerrm;
  end;
  raise exception 'FAIL  % (no error raised)', p_label;
end $$;

create function t.ok(p_cond boolean, p_label text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL  %', p_label; end if;
  raise notice 'PASS  %', p_label;
end $$;
grant execute on all functions in schema t to anon, authenticated, service_role;

create table t.ctx (k text primary key, v text);
grant all on t.ctx to anon, authenticated, service_role;

-- Test fixture: keep the kitchen open around the clock so ordering tests run any time.
update public.opening_hours set opens_at = '00:00', closes_at = '23:59', is_closed = false;
update public.restaurant_settings set order_cutoff_minutes = 0, reservation_lead_minutes = 0;
insert into t.ctx values
  ('date', (public.restaurant_now()::date + 3)::text),
  ('jollof', (select id::text from public.menu_items where slug = 'aurelle-signature-jollof')),
  ('fondant', (select id::text from public.menu_items where slug = 'chocolate-fondant')),
  ('vi', (select id::text from public.delivery_zones where name = 'Victoria Island'));

-- ===================================================================
\echo '--- Accounts and roles'
-- ===================================================================
-- Someone registers with the admin's email but has NOT confirmed it.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'OkonGoodwill13@gmail.com');
select t.ok((select role = 'customer' from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'),
  'unconfirmed sign-up with admin email stays customer');
-- Confirming the inbox grants admin from the invite.
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000a1';
select t.ok((select role = 'admin' from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'),
  'confirmed admin email becomes admin');
select t.ok((select accepted_at is not null from public.staff_invites where email = 'okongoodwill13@gmail.com'),
  'admin invite marked accepted');

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', 'ada@example.com', now(), '{"full_name":"Ada Obi"}'),
  ('00000000-0000-0000-0000-0000000000c2', 'tunde@example.com', now(), '{}');
select t.ok((select count(*) = 2 from public.profiles where role = 'customer' and email in ('ada@example.com','tunde@example.com')),
  'normal sign-ups are customers');

-- Customer session
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
select t.expect_error($$update public.profiles set role = 'admin' where id = auth.uid()$$,
  'role_change_not_allowed', 'customer cannot promote themself');
update public.profiles set full_name = 'Ada O.', phone = '08030000000' where id = auth.uid();
select t.ok((select full_name = 'Ada O.' from public.profiles where id = auth.uid()), 'customer edits own name and phone');
select t.expect_error($$update public.profiles set email = 'x@y.com' where id = auth.uid()$$,
  'permission denied', 'customer cannot change own email column');
select t.ok((select count(*) = 1 from public.profiles), 'customer sees only own profile');
select t.ok((select count(*) = 0 from public.restaurant_settings_private), 'customer cannot read private settings (0 rows)');
reset role;

-- Admin cannot change own role (protects against losing the last admin)
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select t.expect_error($$update public.profiles set role = 'customer' where id = auth.uid()$$,
  'cannot_change_own_role', 'admin cannot change own role');
-- Admin invites a staff member
insert into public.staff_invites (email, role, invited_by) values ('chef.k@example.com', 'staff', auth.uid());
reset role;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-0000000000e1', 'chef.k@example.com', now());
select t.ok((select role = 'staff' from public.profiles where id = '00000000-0000-0000-0000-0000000000e1'),
  'invited staff becomes staff on confirmed sign-up');

-- Expired and revoked invites grant nothing
insert into public.staff_invites (email, role, expires_at) values ('late@example.com', 'staff', now() - interval '1 day');
insert into public.staff_invites (email, role, revoked_at) values ('gone@example.com', 'admin', now());
insert into auth.users (email, email_confirmed_at) values ('late@example.com', now()), ('gone@example.com', now());
select t.ok((select bool_and(role = 'customer') from public.profiles where email in ('late@example.com','gone@example.com')),
  'expired or revoked invites grant nothing');

-- ===================================================================
\echo '--- Reservations'
-- ===================================================================
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.ok((select count(*) > 0 from public.get_available_slots((select v::date from t.ctx where k='date'), 2)),
  'guest can list slots');

insert into t.ctx select 'r1_token', track_token
from public.create_reservation((select v::date from t.ctx where k='date'), '19:00', 2, 'Guest Two', 'g2@example.com',
  '08011112222', 'date_night', 'Window please', null, '11111111-1111-1111-1111-111111111111');
select t.ok((select length(v) = 48 from t.ctx where k = 'r1_token'), 'guest booking returns a private 48-char token');

select t.ok((select is_duplicate and track_token is null from public.create_reservation(
  (select v::date from t.ctx where k='date'), '19:00', 2, 'Guest Two', 'g2@example.com', '08011112222',
  'date_night', null, null, '11111111-1111-1111-1111-111111111111')), 'double submit returns the same booking');

select t.expect_error($$select * from public.reservations$$, 'permission denied', 'guest cannot read reservations table');
select t.expect_error($$select public.get_reservation_by_token('abc')$$, 'permission denied',
  'guest cannot call token lookup directly (server only)');
select t.expect_error($$select * from public.create_reservation(public.restaurant_now()::date - 1, '19:00', 2,
  'X Y', 'x@y.com', '08011112222', 'none', null, null, gen_random_uuid())$$, 'date_in_past', 'past date rejected');
select t.expect_error($$select * from public.create_reservation(public.restaurant_now()::date + 3, '19:10', 2,
  'X Y', 'x@y.com', '08011112222', 'none', null, null, gen_random_uuid())$$, 'invalid_slot', 'off-grid time rejected');
select t.expect_error($$select * from public.create_reservation(public.restaurant_now()::date + 3, '23:30', 2,
  'X Y', 'x@y.com', '08011112222', 'none', null, null, gen_random_uuid())$$, 'outside_hours', 'slot inside 90-min cut-off rejected');
select t.expect_error($$select * from public.create_reservation(public.restaurant_now()::date + 3, '19:00', 20,
  'X Y', 'x@y.com', '08011112222', 'none', null, null, gen_random_uuid())$$, 'party_size', 'party over online max rejected');
reset role;

-- Stored as a hash, not the raw token
select t.ok((select r.track_token_hash = public.hash_token(c.v) and r.track_token_hash <> c.v
  from public.reservations r, t.ctx c where c.k = 'r1_token' and r.email = 'g2@example.com'),
  'only the token hash is stored');

-- Server lookup by token
set role service_role;
select t.ok((select (public.get_reservation_by_token(v) ->> 'status') = 'pending' from t.ctx where k='r1_token'),
  'server finds booking by token; status is pending');
select t.ok(public.get_reservation_by_token('wrong') is null, 'wrong token finds nothing');
reset role;

-- Deposits: 8+ guests and private dining
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
insert into t.ctx select 'big', reservation_id::text from public.create_reservation(
  (select v::date from t.ctx where k='date'), '20:00', 9, 'Ada Obi', 'ada@example.com', '08030000000',
  'birthday', null, null, gen_random_uuid());
select t.ok((select deposit_required and deposit_amount_kobo = 2000000 and user_id = auth.uid()
  from public.reservations where id = (select v::uuid from t.ctx where k='big')),
  '9 guests needs ₦20,000 deposit and links to the customer');
insert into t.ctx select 'pd', reservation_id::text from public.create_reservation(
  (select v::date from t.ctx where k='date'), '20:30', 4, 'Ada Obi', 'ada@example.com', '08030000000',
  'business', null, 'private-dining', gen_random_uuid());
select t.ok((select deposit_amount_kobo = 5000000 from public.reservations where id = (select v::uuid from t.ctx where k='pd')),
  'private dining needs ₦50,000 deposit');
select t.ok((select count(*) = 2 from public.reservations), 'customer sees only own reservations');
update public.reservations set status = 'confirmed' where id = (select v::uuid from t.ctx where k='big');
reset role;
select t.ok((select status = 'pending' from public.reservations where id = (select v::uuid from t.ctx where k='big')),
  'customer cannot confirm their own booking (no rows changed)');

-- Other customer cannot see Ada's bookings
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', false);
select t.ok((select count(*) = 0 from public.reservations), 'another customer sees none of them');
reset role;

-- Staff cannot confirm an unpaid deposit booking
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
select t.expect_error($$update public.reservations set status = 'confirmed' where id = (select v::uuid from t.ctx where k='big')$$,
  'reservations_confirm_needs_deposit', 'deposit booking cannot be confirmed before payment');
reset role;

-- Server verifies deposit through Paystack
set role service_role;
select public.attach_deposit_payment((select v::uuid from t.ctx where k='big'), 'PSK-DEP-1');
select t.expect_error($$select public.mark_deposit_paid('PSK-DEP-1', 100)$$, 'amount_mismatch', 'deposit with wrong amount rejected');
select public.mark_deposit_paid('PSK-DEP-1', 2000000);
select t.ok((select public.mark_deposit_paid('PSK-DEP-1', 2000000) is not null), 'repeat verification is harmless');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
update public.reservations set status = 'confirmed' where id = (select v::uuid from t.ctx where k='big');
select t.ok((select status = 'confirmed' from public.reservations where id = (select v::uuid from t.ctx where k='big')),
  'staff confirms once deposit is paid');
update public.reservations set status = 'cancelled' where id = (select v::uuid from t.ctx where k='big');
select t.ok((select deposit_refund_status = 'pending' from public.reservations where id = (select v::uuid from t.ctx where k='big')),
  'cancelling a paid deposit queues a refund');
select t.expect_error($$update public.reservations set deposit_refund_status = 'refunded' where id = (select v::uuid from t.ctx where k='big')$$,
  'refund_admin_only', 'staff cannot mark refunds');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
update public.reservations set deposit_refund_status = 'refunded' where id = (select v::uuid from t.ctx where k='big');
select t.ok((select deposit_refunded_at is not null from public.reservations where id = (select v::uuid from t.ctx where k='big')),
  'admin marks refund; timestamp recorded');
select t.expect_error($$update public.reservations set status = 'pending' where id = (select v::uuid from t.ctx where k='big')$$,
  'invalid_reservation_transition', 'cancelled booking cannot be reopened');
reset role;

select t.ok((select count(*) >= 1 from public.notifications where user_id = '00000000-0000-0000-0000-0000000000c1'),
  'customer receives in-app notification on status change');

-- Capacity counts guests, not bookings
update public.restaurant_settings_private set covers_per_slot = 10;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select * from public.create_reservation((select v::date from t.ctx where k='date'), '13:00', 6, 'A B', 'a@b.com', '08011112222', 'none', null, null, gen_random_uuid()) \gset
select t.expect_error($$select * from public.create_reservation((select v::date from t.ctx where k='date'), '13:00', 5,
  'C D', 'c@d.com', '08011112222', 'none', null, null, gen_random_uuid())$$, 'slot_full', '6 + 5 guests exceeds 10 covers');
select t.ok((select count(*) = 1 from public.create_reservation((select v::date from t.ctx where k='date'), '13:00', 4,
  'E F', 'e@f.com', '08011112222', 'none', null, null, gen_random_uuid())), '6 + 4 guests fits exactly');
select t.ok((select not available from public.get_available_slots((select v::date from t.ctx where k='date'), 1) where slot_time = '13:00'),
  'full slot shows as unavailable');
reset role;

-- ===================================================================
\echo '--- Orders'
-- ===================================================================
set role anon;
select set_config('request.jwt.claim.sub', '', false);
insert into t.ctx select 'o1_token', track_token from public.create_order(
  jsonb_build_array(jsonb_build_object('menu_item_id', (select v from t.ctx where k='jollof'), 'qty', 1),
                    jsonb_build_object('menu_item_id', (select v from t.ctx where k='jollof'), 'qty', 1)),
  'delivery', (select v::uuid from t.ctx where k='vi'), 'Guest Buyer', 'buyer@example.com', '08022223333',
  '12 Akin Adesola Street', null, 'paystack', null, '22222222-2222-2222-2222-222222222222');
select t.ok((select is_duplicate from public.create_order('[]'::jsonb, 'pickup', null, 'x', 'x@y.com', '0', null, null,
  'cash', null, '22222222-2222-2222-2222-222222222222')), 'double tap returns the existing order, no new one');
select t.expect_error($$select * from public.orders$$, 'permission denied', 'guest cannot read orders table');
select t.expect_error($$select * from public.create_order('[{"menu_item_id":"00000000-0000-0000-0000-000000000000","qty":1}]',
  'pickup', null, 'X Y', 'x@y.com', '08011112222', null, null, 'cash', null, gen_random_uuid())$$, 'item_unavailable', 'unknown dish rejected');
select t.expect_error(format($$select * from public.create_order('[{"menu_item_id":"%s","qty":99}]',
  'pickup', null, 'X Y', 'x@y.com', '08011112222', null, null, 'cash', null, gen_random_uuid())$$, (select v from t.ctx where k='jollof')),
  'invalid_quantity', 'silly quantity rejected');
select t.expect_error(format($$select * from public.create_order('[{"menu_item_id":"%s","qty":1}]',
  'delivery', null, 'X Y', 'x@y.com', '08011112222', '1 Some Road', null, 'cash', null, gen_random_uuid())$$, (select v from t.ctx where k='jollof')),
  'zone_not_supported', 'delivery outside zones rejected (pickup offered instead)');
reset role;

select t.ok((select subtotal_kobo = 3000000 and delivery_fee_kobo = 250000 and total_kobo = 3250000
  from public.orders where email = 'buyer@example.com'), 'server totals: 2 x ₦15,000 + ₦2,500 = ₦32,500');
select t.ok((select qty = 2 and name_snapshot = 'AURÉLLE Signature Jollof' from public.order_items
  where order_id = (select id from public.orders where email = 'buyer@example.com')), 'duplicate lines merged, name snapshot saved');

-- Admin marks a dish unavailable: it can no longer be ordered
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
update public.menu_items set is_available = false where slug = 'chocolate-fondant';
reset role;
set role anon;
select t.expect_error(format($$select * from public.create_order('[{"menu_item_id":"%s","qty":1}]',
  'pickup', null, 'X Y', 'x@y.com', '08011112222', null, null, 'cash', null, gen_random_uuid())$$, (select v from t.ctx where k='fondant')),
  'item_unavailable', 'unavailable dish cannot be ordered');
select t.ok((select not is_available from public.menu_items where slug = 'chocolate-fondant'), 'public menu reflects the admin change');
reset role;

-- Card order cannot enter the kitchen before payment is verified
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select t.expect_error($$update public.orders set status = 'confirmed' where email = 'buyer@example.com'$$,
  'orders_paystack_before_kitchen', 'unpaid card order cannot be confirmed');
reset role;

set role service_role;
select public.attach_order_payment((select id from public.orders where email = 'buyer@example.com'), 'PSK-ORD-1');
select t.ok(public.record_payment_event('PSK-ORD-1:charge.success', 'PSK-ORD-1', 'charge.success', 3250000, '{}'), 'first webhook recorded');
select t.ok(not public.record_payment_event('PSK-ORD-1:charge.success', 'PSK-ORD-1', 'charge.success', 3250000, '{}'), 'replayed webhook ignored');
select t.expect_error($$select public.mark_order_paid('PSK-ORD-1', 1000)$$, 'amount_mismatch', 'underpayment rejected');
select public.mark_order_paid('PSK-ORD-1', 3250000);
select t.ok((select (public.get_order_by_token(v) ->> 'payment_status') = 'paid' from t.ctx where k='o1_token'),
  'guest tracking shows paid after server verification');
reset role;

-- Signed-in customer order, then staff workflow
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
select * from public.create_order(format('[{"menu_item_id":"%s","qty":1}]', (select v from t.ctx where k='jollof'))::jsonb,
  'pickup', null, 'Ada Obi', 'ada@example.com', '08030000000', null, null, 'cash', null, gen_random_uuid()) \gset ada_
select t.ok((select count(*) = 1 from public.orders), 'customer sees own order only');
select t.expect_error($$update public.orders set total_kobo = 1 where user_id = auth.uid()$$, 'permission denied',
  'customer cannot change order total');
select t.expect_error($$update public.orders set payment_status = 'paid' where user_id = auth.uid()$$, 'permission denied',
  'customer cannot mark own order paid');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
select t.ok((select count(*) = 2 from public.orders), 'staff sees the unassigned queue');
select t.expect_error($$update public.orders set assigned_to = '00000000-0000-0000-0000-0000000000a1' where order_no = '$$ || :'ada_order_no' || $$'$$,
  'staff_can_only_claim_for_self|row-level security', 'staff cannot assign orders to others');
update public.orders set assigned_to = auth.uid(), status = 'confirmed' where order_no = :'ada_order_no';
update public.orders set status = 'preparing' where order_no = :'ada_order_no';
select t.expect_error($$update public.orders set status = 'delivered' where order_no = '$$ || :'ada_order_no' || $$'$$,
  'invalid_order_transition', 'cannot skip from preparing to delivered');
update public.menu_items set price_kobo = 1;  -- RLS: matches 0 rows for staff
select t.expect_error($$select public.admin_overview()$$, 'admin_only', 'staff cannot see revenue overview');
reset role;
-- Staff update attempt on menu affected nothing even if no error surfaced
select t.ok((select min(price_kobo) > 1 from public.menu_items), 'menu prices untouched by staff');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
select t.ok((select status = 'preparing' from public.orders where order_no = :'ada_order_no'),
  'customer sees status updated by staff');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select t.ok((select (public.admin_overview() ->> 'total_orders')::int = 2), 'admin overview counts orders');
reset role;


-- ===================================================================
\echo '--- Branches'
-- ===================================================================
update public.restaurant_settings_private set covers_per_slot = 10;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.ok((select count(*) = 1 from public.create_reservation((select v::date from t.ctx where k='date'), '14:00', 10,
  'Lagos Party', 'l@p.com', '08011112222', 'none', null, null, gen_random_uuid(), 'lagos')), 'Lagos 14:00 filled with 10 guests');
select t.ok((select not available from public.get_available_slots((select v::date from t.ctx where k='date'), 2, 'lagos') where slot_time = '14:00'),
  'Lagos 14:00 shows full');
select t.ok((select available from public.get_available_slots((select v::date from t.ctx where k='date'), 2, 'abuja') where slot_time = '14:00'),
  'Abuja 14:00 still free: each branch has its own tables');
select t.ok((select count(*) = 1 from public.create_reservation((select v::date from t.ctx where k='date'), '14:00', 2,
  'Abuja Pair', 'a@p.com', '08011112222', 'none', null, null, gen_random_uuid(), 'abuja')), 'Abuja booking at same time succeeds');
select t.expect_error($$select * from public.create_reservation((select v::date from t.ctx where k='date'), '14:00', 2,
  'X Y', 'x@y.com', '08011112222', 'none', null, null, gen_random_uuid(), 'kano')$$, 'branch_not_found', 'unknown branch rejected');
reset role;
select t.ok((select count(*) = 0 from public.reservations where branch_id is null), 'every booking has a branch');
select t.ok((select (public.get_reservation_by_token((select v from t.ctx where k='r1_token')) ->> 'branch_city') is not null), 'tracking shows the branch city');


-- ===================================================================
\echo '--- Order branches'
-- ===================================================================
select t.ok((select count(*) = 4 from public.delivery_zones z join public.branches b on b.id = z.branch_id where b.slug = 'abuja'),
  'Abuja has its own 4 delivery zones');
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.expect_error(format($$select * from public.create_order('[{"menu_item_id":"%s","qty":1}]'::jsonb, 'delivery',
  (select v::uuid from t.ctx where k='vi'), 'Zone Test', 'z@t.com', '08022223333', '5 Aminu Kano Crescent', null, 'cash', null,
  gen_random_uuid(), 'abuja')$$, (select v from t.ctx where k='jollof')), 'zone_not_supported', 'Abuja kitchen cannot deliver to a Lagos zone');
select t.ok((select count(*) = 1 from public.create_order(format('[{"menu_item_id":"%s","qty":2}]', (select v from t.ctx where k='jollof'))::jsonb,
  'pickup', null, 'PH Pickup', 'p@h.com', '08022223333', null, null, 'cash', null, gen_random_uuid(), 'port-harcourt')),
  'Port Harcourt pickup order succeeds');
reset role;
select t.ok((select count(*) = 0 from public.orders where branch_id is null), 'every order has a branch');
select t.ok((select (public.get_order_by_token((select v from t.ctx where k='o1_token')) ->> 'branch_city') = 'Lagos'),
  'order tracking shows the branch city');


-- ===================================================================
\echo '--- Staff branches'
-- ===================================================================
insert into public.staff_invites (email, role, branch_id)
  values ('abuja.chef@example.com', 'staff', (select id from public.branches where slug = 'abuja'));
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-0000000000f1', 'abuja.chef@example.com', now());
select t.ok((select role = 'staff' and branch_id = (select id from public.branches where slug = 'abuja')
  from public.profiles where id = '00000000-0000-0000-0000-0000000000f1'), 'invite puts new staff in the Abuja kitchen');
insert into t.ctx values ('ph_order', (select o.id::text from public.orders o join public.branches b on b.id = o.branch_id where b.slug = 'port-harcourt' limit 1));
-- An Abuja order to work on
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select count(*) from public.create_order(format('[{"menu_item_id":"%s","qty":1}]', (select v from t.ctx where k='jollof'))::jsonb,
  'pickup', null, 'Abuja Pickup', 'a@b.com', '08022223333', null, null, 'cash', null, gen_random_uuid(), 'abuja');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
select t.ok((select count(*) >= 1 and bool_and(b.slug = 'abuja') from public.orders o join public.branches b on b.id = o.branch_id),
  'Abuja staff see only Abuja orders');
select t.ok((select count(*) >= 1 and bool_and(b.slug = 'abuja') from public.reservations r join public.branches b on b.id = r.branch_id),
  'Abuja staff see only Abuja bookings');
update public.orders set status = 'confirmed' where customer_name = 'Abuja Pickup';
update public.orders set status = 'confirmed' where id = (select v::uuid from t.ctx where k='ph_order');  -- RLS: 0 rows
update public.reservations set status = 'confirmed' where name = 'Lagos Party';                    -- RLS: 0 rows
select t.expect_error($$update public.profiles set branch_id = null where id = auth.uid()$$, 'permission denied', 'staff cannot move themselves to another kitchen');
select t.ok((select public.set_sold_out((select v::uuid from t.ctx where k='jollof'), null, true)), 'Abuja staff mark a dish sold out at their kitchen');
select t.expect_error($$select public.set_sold_out((select v::uuid from t.ctx where k='jollof'), 'lagos', true)$$, 'other_kitchen', 'Abuja staff cannot mark dishes sold out in Lagos');
select t.expect_error($$select public.set_item_availability((select v::uuid from t.ctx where k='jollof'), false)$$, 'admin_only', 'only the admin takes a dish off the menu');
update public.menu_items set price_kobo = 1 where id = (select v::uuid from t.ctx where k='jollof');  -- RLS: 0 rows
reset role;
select t.ok((select status = 'confirmed' from public.orders where customer_name = 'Abuja Pickup'), 'Abuja staff moved an Abuja order on');
select t.ok((select status = 'pending' from public.orders where id = (select v::uuid from t.ctx where k='ph_order')), 'Port Harcourt order untouched by Abuja staff');
select t.ok((select status = 'pending' from public.reservations where name = 'Lagos Party'), 'Lagos booking untouched by Abuja staff');
select t.ok((select price_kobo > 1 from public.menu_items where id = (select v::uuid from t.ctx where k='jollof')), 'staff still cannot change prices');
select t.ok((select public.is_sold_out((select v::uuid from t.ctx where k='jollof'), id) from public.branches where slug = 'abuja'), 'jollof sold out in Abuja');
select t.ok((select not public.is_sold_out((select v::uuid from t.ctx where k='jollof'), id) from public.branches where slug = 'lagos'), 'jollof still on in Lagos');

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.expect_error(format($$select * from public.create_order('[{"menu_item_id":"%s","qty":1}]'::jsonb, 'pickup', null, 'Sold Out', 's@o.com', '08022223333', null, null, 'cash', null, gen_random_uuid(), 'abuja')$$,
  (select v from t.ctx where k='jollof')), 'item_sold_out', 'Abuja cannot take an order for its sold-out dish');
select t.ok((select count(*) = 1 from public.create_order(format('[{"menu_item_id":"%s","qty":1}]', (select v from t.ctx where k='jollof'))::jsonb,
  'pickup', null, 'Lagos Jollof', 'l@f.com', '08022223333', null, null, 'cash', null, gen_random_uuid(), 'lagos')), 'Lagos can still sell it');
select t.expect_error($$insert into public.menu_item_sold_out (menu_item_id, branch_id, sold_out_on) select id, (select id from public.branches limit 1), current_date from public.menu_items limit 1$$,
  'permission denied|row-level security', 'guests cannot mark dishes sold out directly');
reset role;
-- Yesterday's sold-out mark no longer counts.
update public.menu_item_sold_out set sold_out_on = public.restaurant_now()::date - 1;
select t.ok((select not public.is_sold_out((select v::uuid from t.ctx where k='jollof'), id) from public.branches where slug = 'abuja'), 'sold out resets the next day');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
select t.expect_error($$select public.set_sold_out((select v::uuid from t.ctx where k='jollof'), 'lagos', true)$$, 'staff_only', 'customers cannot mark dishes sold out');
select t.expect_error($$select public.admin_invite_staff('x@y.com', 'staff', 'lagos')$$, 'admin_only', 'customers cannot invite staff');
reset role;


-- ===================================================================
\echo '--- Team and report'
-- ===================================================================
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select public.admin_invite_staff('Tunde@Example.com', 'staff', 'lagos');
reset role;
select t.ok((select role = 'staff' and branch_id = (select id from public.branches where slug = 'lagos') from public.profiles where email = 'tunde@example.com'),
  'inviting an existing account makes it Lagos staff at once');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select public.admin_invite_staff('new.cook@example.com', 'staff', 'port-harcourt');
select public.admin_invite_staff('new.cook@example.com', 'staff', 'abuja');
reset role;
select t.ok((select count(*) = 1 from public.staff_invites where email = 'new.cook@example.com' and revoked_at is null), 'a new invite replaces the old one');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
select t.expect_error($$select public.admin_invite_staff('x@y.com', 'admin', null)$$, 'admin_only', 'staff cannot invite anyone');
select t.expect_error($$select public.admin_report(current_date - 7, current_date, null)$$, 'admin_only', 'staff cannot see takings');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select t.expect_error($$select public.admin_update_member(auth.uid(), 'customer', null)$$, 'cannot_change_own_role', 'admin cannot remove their own access');
select public.admin_update_member((select id from public.profiles where email = 'tunde@example.com'), 'customer', null);
select t.ok((select (public.admin_report(public.restaurant_now()::date - 1, public.restaurant_now()::date, null) ->> 'orders_taken') is not null), 'admin report runs');
select t.ok((select jsonb_array_length(public.admin_report(public.restaurant_now()::date - 6, public.restaurant_now()::date, null) -> 'by_day') = 7), 'report has one row per day');
select t.ok((select jsonb_array_length(public.admin_report(public.restaurant_now()::date, public.restaurant_now()::date, 'abuja') -> 'by_branch') = 1), 'report filters to one kitchen');
reset role;
select t.ok((select role = 'customer' and branch_id is null from public.profiles where email = 'tunde@example.com'), 'removed member is back to customer');


-- ===================================================================
\echo '--- Guest accounts'
-- ===================================================================
-- A guest books and orders without an account, then registers with that email.
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select count(*) from public.create_reservation((select v::date from t.ctx where k='date'), '15:00', 2,
  'Funmi Ade', 'Funmi@Example.com', '08033334444', 'none', null, null, gen_random_uuid(), 'lagos');
select count(*) from public.create_order(format('[{"menu_item_id":"%s","qty":1}]', (select v from t.ctx where k='jollof'))::jsonb,
  'pickup', null, 'Funmi Ade', 'funmi@example.com', '08033334444', null, null, 'cash', null, gen_random_uuid(), 'lagos');
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b1', 'funmi@example.com');
select t.ok((select count(*) = 0 from public.reservations where user_id = '00000000-0000-0000-0000-0000000000b1'), 'history not linked before the email is confirmed');
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000000b1';
select t.ok((select count(*) = 1 from public.reservations where user_id = '00000000-0000-0000-0000-0000000000b1'), 'earlier booking linked once the email is confirmed');
select t.ok((select count(*) = 1 from public.orders where user_id = '00000000-0000-0000-0000-0000000000b1'), 'earlier order linked once the email is confirmed');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', false);
select t.ok((select count(*) = 1 from public.reservations), 'guest sees only their own bookings');
select public.cancel_my_order((select id from public.orders where email = 'funmi@example.com'));
select t.ok((select status = 'cancelled' from public.orders where email = 'funmi@example.com'), 'guest cancels an order the kitchen has not accepted');
select public.cancel_my_reservation((select id from public.reservations where email = 'funmi@example.com'));
select t.ok((select status = 'cancelled' from public.reservations where email = 'funmi@example.com'), 'guest cancels their own booking');
select t.expect_error($$select public.cancel_my_reservation((select id from public.reservations where name = 'Abuja Pair'))$$, 'booking_not_found', 'guest cannot cancel someone else''s booking');
reset role;

-- Too close to the table: a booking 1 hour from now can't be cancelled online.
update public.restaurant_settings set reservation_lead_minutes = 0;
insert into public.reservations (user_id, branch_id, name, email, phone, reservation_date, slot_time, guests, status, idempotency_key, track_token_hash)
select '00000000-0000-0000-0000-0000000000b1', (select id from public.branches where slug = 'lagos'), 'Funmi Ade', 'funmi@example.com', '08033334444',
  (public.restaurant_now() + interval '1 hour')::date, (public.restaurant_now() + interval '1 hour')::time, 2, 'confirmed', gen_random_uuid(), 'x';
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', false);
select t.expect_error($$select public.cancel_my_reservation((select id from public.reservations where status = 'confirmed' and email = 'funmi@example.com'))$$,
  'too_late_to_cancel', 'cannot cancel online within 2 hours of the table');
reset role;


-- ===================================================================
\echo '--- Enquiries'
-- ===================================================================
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t.ok((select public.submit_enquiry('private-dining', 'abuja', 'private-dining', 'Kunle Bello', 'Kunle@Example.com', '08055556666',
  'Dinner for 12 on a Friday, set menu please.', (select v::date from t.ctx where k='date'), 12) is not null), 'guest sends a private dining enquiry');
select t.expect_error($$insert into public.enquiries (name, email, message) values ('Spam Bot', 's@b.com', 'buy now buy now')$$, 'permission denied|row-level security', 'direct inserts are closed');
select t.expect_error($$select public.submit_enquiry('general', null, null, 'X', 'x@y.com', null, 'Hello there', null, null)$$, 'invalid_name', 'too-short name rejected');
select t.expect_error($$select public.submit_enquiry('general', null, null, 'Xy Z', 'not-an-email', null, 'Hello there', null, null)$$, 'invalid_email', 'bad email rejected');
select t.expect_error($$select public.submit_enquiry('lottery', null, null, 'Xy Z', 'x@y.com', null, 'Hello there', null, null)$$, 'invalid_topic', 'unknown topic rejected');
select public.submit_enquiry('general', null, null, 'Flood Test', 'flood@example.com', null, 'Message number one', null, null);
select public.submit_enquiry('general', null, null, 'Flood Test', 'flood@example.com', null, 'Message number two', null, null);
select public.submit_enquiry('general', null, null, 'Flood Test', 'flood@example.com', null, 'Message number three', null, null);
select public.submit_enquiry('general', null, null, 'Flood Test', 'flood@example.com', null, 'Message number four', null, null);
select public.submit_enquiry('general', null, null, 'Flood Test', 'flood@example.com', null, 'Message number five', null, null);
select t.expect_error($$select public.submit_enquiry('general', null, null, 'Flood Test', 'flood@example.com', null, 'Message number six', null, null)$$, 'too_many_messages', 'sixth message in a day from one email is refused');
select t.expect_error($$select count(*) from public.enquiries$$, 'permission denied', 'guests cannot read messages');
reset role;
select t.ok((select topic = 'private-dining' and email = 'kunle@example.com' and b.slug = 'abuja' from public.enquiries e join public.branches b on b.id = e.branch_id where e.name = 'Kunle Bello'),
  'enquiry stored with its topic and kitchen');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
select t.ok((select count(*) = 0 from public.enquiries), 'staff cannot read messages');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
select t.ok((select count(*) >= 6 from public.enquiries), 'admin reads messages');
update public.enquiries set is_read = true, handled_by = auth.uid() where name = 'Kunle Bello';
reset role;
select t.ok((select is_read from public.enquiries where name = 'Kunle Bello'), 'admin marks a message handled');

\echo '--- ALL CHECKS PASSED'
