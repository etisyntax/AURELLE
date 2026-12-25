-- AURÉLLE / AUR-WEB-001
-- 12. Orders and delivery zones belong to a branch
-- Each kitchen delivers to its own areas. A zone belongs to one branch, an order
-- records the branch that cooks it, and a delivery order may only use a zone of
-- that branch. The branch argument comes last with a default, so older callers
-- keep working and land on the first branch.

alter table public.delivery_zones
  add column branch_id uuid references public.branches (id) on delete restrict;

-- The four original zones are all in Lagos.
update public.delivery_zones
set branch_id = (select id from public.branches where slug = 'lagos')
where branch_id is null;

-- Fallback for a database without the Lagos branch: first branch.
update public.delivery_zones
set branch_id = (select id from public.branches order by sort_order limit 1)
where branch_id is null;

alter table public.delivery_zones alter column branch_id set not null;
create index delivery_zones_branch on public.delivery_zones (branch_id, sort_order) where is_active;

insert into public.delivery_zones (name, fee_kobo, eta_minutes, sort_order, branch_id)
select z.name, z.fee, z.eta, z.sort, b.id
from (values
  ('abuja', 'Wuse 2 and Wuse',      200000, 30, 1),
  ('abuja', 'Maitama',              250000, 35, 2),
  ('abuja', 'Asokoro and Garki',    300000, 45, 3),
  ('abuja', 'Jabi and Utako',       300000, 45, 4),
  ('port-harcourt', 'GRA Phase 1 to 3', 200000, 30, 1),
  ('port-harcourt', 'Old GRA',          250000, 35, 2),
  ('port-harcourt', 'Trans Amadi',      350000, 45, 3),
  ('port-harcourt', 'Rumuola and Rumuokoro', 400000, 55, 4)
) as z(branch, name, fee, eta, sort)
join public.branches b on b.slug = z.branch
where not exists (select 1 from public.delivery_zones d where d.branch_id = b.id and d.name = z.name);

alter table public.orders
  add column branch_id uuid references public.branches (id) on delete restrict;

update public.orders o
set branch_id = coalesce(
  (select z.branch_id from public.delivery_zones z where z.id = o.zone_id),
  (select id from public.branches order by sort_order limit 1))
where branch_id is null;

alter table public.orders alter column branch_id set not null;
create index orders_branch_created on public.orders (branch_id, created_at desc);

-- Replace the ordering entry point with a branch-aware version.
drop function public.create_order(jsonb, public.fulfilment_type, uuid, text, text, text, text, text, public.payment_method, text, uuid);

create function public.create_order(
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
  p_idempotency_key  uuid,
  p_branch           text default null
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
  v_branch   uuid;
begin
  if p_idempotency_key is null then raise exception 'idempotency_key_required'; end if;

  select * into v_order from public.orders o where o.idempotency_key = p_idempotency_key;
  if found then
    return query select v_order.id, v_order.order_no, v_order.total_kobo, null::text, true;
    return;
  end if;

  v_problem := public.ordering_problem();
  if v_problem is not null then raise exception '%', v_problem; end if;

  v_branch := public.resolve_branch(p_branch);

  if coalesce(char_length(trim(p_name)), 0) < 2 then raise exception 'invalid_name'; end if;
  if p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if coalesce(char_length(regexp_replace(p_phone, '\D', '', 'g')), 0) < 10 then raise exception 'invalid_phone'; end if;
  if char_length(coalesce(p_notes, '')) > 500 or char_length(coalesce(p_address_notes, '')) > 300 then
    raise exception 'notes_too_long';
  end if;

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
    select z.fee_kobo into v_fee from public.delivery_zones z
    where z.id = p_zone_id and z.is_active and z.branch_id = v_branch;
    if not found then raise exception 'zone_not_supported'; end if;
  end if;

  insert into public.orders (
    user_id, branch_id, customer_name, email, phone, fulfilment, zone_id, address_line, address_notes,
    subtotal_kobo, delivery_fee_kobo, total_kobo, payment_method, notes,
    idempotency_key, track_token_hash
  ) values (
    auth.uid(), v_branch, trim(p_name), lower(trim(p_email)), trim(p_phone), p_fulfilment,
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

revoke all on function public.create_order(jsonb, public.fulfilment_type, uuid, text, text, text, text, text, public.payment_method, text, uuid, text) from public;
grant execute on function public.create_order(jsonb, public.fulfilment_type, uuid, text, text, text, text, text, public.payment_method, text, uuid, text) to anon, authenticated;

-- The order tracking page now shows the branch and the expected time.
create or replace function public.get_order_by_token(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id, 'order_no', o.order_no, 'status', o.status, 'fulfilment', o.fulfilment,
    'payment_method', o.payment_method, 'payment_status', o.payment_status,
    'subtotal_kobo', o.subtotal_kobo, 'delivery_fee_kobo', o.delivery_fee_kobo,
    'total_kobo', o.total_kobo, 'customer_name', o.customer_name, 'email', o.email,
    'zone', z.name, 'eta_minutes', z.eta_minutes, 'address_line', o.address_line,
    'branch_city', b.city, 'branch_street', b.street, 'branch_area', b.area, 'branch_phone', b.phone,
    'created_at', o.created_at, 'updated_at', o.updated_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', i.name_snapshot, 'qty', i.qty,
        'unit_price_kobo', i.unit_price_kobo, 'line_total_kobo', i.line_total_kobo))
      from public.order_items i where i.order_id = o.id), '[]'::jsonb)
  )
  from public.orders o
  join public.branches b on b.id = o.branch_id
  left join public.delivery_zones z on z.id = o.zone_id
  where o.track_token_hash = public.hash_token(p_token);
$$;
