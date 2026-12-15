begin;

insert into public.locations (
  id,
  slug,
  name,
  address_line1,
  address_line2,
  postal_code,
  city,
  country_code,
  phone,
  is_active,
  accepts_orders,
  pickup_enabled,
  delivery_enabled,
  min_order_cents,
  delivery_fee_cents,
  estimated_prep_minutes,
  archived_at
)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'mm-burger-mengede',
    'M&M Burger',
    'Am Amtshaus 13',
    'Mengede',
    '44359',
    'Dortmund',
    'DE',
    '0231 62872087',
    true,
    true,
    true,
    false,
    0,
    0,
    20,
    null
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'beispiel-filiale-2',
    'Beispiel Filiale 2',
    'Beispielstraße 2',
    null,
    '44135',
    'Dortmund',
    'DE',
    null,
    false,
    false,
    true,
    false,
    0,
    0,
    20,
    now()
  )
on conflict (id) do update set
  slug = excluded.slug,
  name = excluded.name,
  address_line1 = excluded.address_line1,
  address_line2 = excluded.address_line2,
  postal_code = excluded.postal_code,
  city = excluded.city,
  country_code = excluded.country_code,
  phone = excluded.phone,
  is_active = excluded.is_active,
  accepts_orders = excluded.accepts_orders,
  pickup_enabled = excluded.pickup_enabled,
  delivery_enabled = excluded.delivery_enabled,
  min_order_cents = excluded.min_order_cents,
  delivery_fee_cents = excluded.delivery_fee_cents,
  estimated_prep_minutes = excluded.estimated_prep_minutes,
  archived_at = excluded.archived_at;

delete from public.location_opening_hours
where location_id in (
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222'
);

-- TODO: Placeholder hours. Confirm them with the owner and later maintain them in the admin panel.
insert into public.location_opening_hours (
  id,
  location_id,
  weekday,
  open_time,
  close_time
)
values
  ('11111111-1111-4111-8111-111111110001', '11111111-1111-4111-8111-111111111111', 0, '16:00', '22:00'),
  ('11111111-1111-4111-8111-111111110002', '11111111-1111-4111-8111-111111111111', 1, '16:00', '22:00'),
  ('11111111-1111-4111-8111-111111110003', '11111111-1111-4111-8111-111111111111', 2, '16:00', '22:00'),
  ('11111111-1111-4111-8111-111111110004', '11111111-1111-4111-8111-111111111111', 3, '16:00', '22:00'),
  ('11111111-1111-4111-8111-111111110005', '11111111-1111-4111-8111-111111111111', 4, '16:00', '22:00'),
  ('11111111-1111-4111-8111-111111110006', '11111111-1111-4111-8111-111111111111', 5, '16:00', '22:00'),
  ('11111111-1111-4111-8111-111111110007', '11111111-1111-4111-8111-111111111111', 6, '16:00', '22:00')
on conflict (id) do update set
  location_id = excluded.location_id,
  weekday = excluded.weekday,
  open_time = excluded.open_time,
  close_time = excluded.close_time;

insert into public.categories (id, location_id, name, sort_order, is_active)
values
  (
    '11111111-1111-4111-8111-111111111101',
    '11111111-1111-4111-8111-111111111111',
    '[DUMMY] Burger',
    10,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    '11111111-1111-4111-8111-111111111111',
    '[DUMMY] Beilagen',
    20,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222201',
    '22222222-2222-4222-8222-222222222222',
    '[DUMMY] Veggie',
    10,
    false
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '22222222-2222-4222-8222-222222222222',
    '[DUMMY] Salate',
    20,
    false
  )
on conflict (id) do update set
  location_id = excluded.location_id,
  name = excluded.name,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

insert into public.menu_items (
  id,
  location_id,
  category_id,
  name,
  description,
  price_cents,
  allergens,
  additives,
  is_available,
  sort_order
)
values
  (
    '11111111-1111-4111-8111-111111111201',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111101',
    '[DUMMY] Beispiel Burger',
    'DUMMY-DATENSATZ – kein echter Menüartikel und kein echter Preis.',
    0,
    '{}',
    '{}',
    true,
    10
  ),
  (
    '11111111-1111-4111-8111-111111111202',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111102',
    '[DUMMY] Beispiel Pommes',
    'DUMMY-DATENSATZ – kein echter Menüartikel und kein echter Preis.',
    0,
    '{}',
    '{}',
    false,
    10
  ),
  (
    '22222222-2222-4222-8222-222222222301',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222201',
    '[DUMMY] Beispiel Veggie Burger',
    'DUMMY-DATENSATZ – separates Beispielmenü für Filiale 2.',
    0,
    '{}',
    '{}',
    false,
    10
  ),
  (
    '22222222-2222-4222-8222-222222222302',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222202',
    '[DUMMY] Beispiel Salat',
    'DUMMY-DATENSATZ – separates Beispielmenü für Filiale 2.',
    0,
    '{}',
    '{}',
    false,
    10
  )
on conflict (id) do update set
  location_id = excluded.location_id,
  category_id = excluded.category_id,
  name = excluded.name,
  description = excluded.description,
  price_cents = excluded.price_cents,
  allergens = excluded.allergens,
  additives = excluded.additives,
  is_available = excluded.is_available,
  sort_order = excluded.sort_order;

insert into public.option_groups (id, menu_item_id, name, min_select, max_select)
values
  (
    '11111111-1111-4111-8111-111111111301',
    '11111111-1111-4111-8111-111111111201',
    '[DUMMY] Beispiel Sauce',
    0,
    1
  ),
  (
    '22222222-2222-4222-8222-222222222401',
    '22222222-2222-4222-8222-222222222301',
    '[DUMMY] Beispiel Größe',
    1,
    1
  )
on conflict (id) do update set
  menu_item_id = excluded.menu_item_id,
  name = excluded.name,
  min_select = excluded.min_select,
  max_select = excluded.max_select;

insert into public.options (id, group_id, name, price_delta_cents, is_available)
values
  (
    '11111111-1111-4111-8111-111111111401',
    '11111111-1111-4111-8111-111111111301',
    '[DUMMY] Beispiel Sauce',
    0,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222501',
    '22222222-2222-4222-8222-222222222401',
    '[DUMMY] Beispiel Standardgröße',
    0,
    false
  )
on conflict (id) do update set
  group_id = excluded.group_id,
  name = excluded.name,
  price_delta_cents = excluded.price_delta_cents,
  is_available = excluded.is_available;

commit;
