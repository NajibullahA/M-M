import { readFile, writeFile } from "node:fs/promises";

const source = JSON.parse(
  await readFile("data/mm_menu_extracted_corrected.json", "utf8"),
);

const categoryNames = new Map([
  ["Tasty Burger", "Tasty Burger"],
  ["SMASH BURGER", "Smash Burger"],
  ["KIDS MENÜ", "Kids Menü"],
  ["FINGER FOOD", "Finger Food"],
  ["GETRÄNKE", "Getränke"],
  ["DIPS", "Dips"],
  ["EXTRAS", "Extras"],
]);

const categoryOrder = [
  "Tasty Burger",
  "Smash Burger",
  "Kids Menü",
  "Finger Food",
  "Getränke",
  "Dips",
  "Extras",
];

function cleanText(value) {
  if (value === null) return null;
  return value
    .replace(/\s+/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/,\s*/g, ", ")
    .replace(/\s+-\s+/g, " – ")
    .replace(/([\p{L}])-\s+(?=[\p{L}])/gu, "$1-")
    .trim();
}

const itemSort = new Map();
const products = source.products.map((product) => {
  const category = categoryNames.get(product.category);
  if (!category) throw new Error(`Unknown category: ${product.category}`);
  const sortOrder = (itemSort.get(category) ?? 0) + 10;
  itemSort.set(category, sortOrder);

  let description = cleanText(product.description);
  if (product.number === "17") {
    description =
      "Knusprig panierte Chicken Finger mit Chili-Cheese-Sauce und Mayonnaise, scharfe Samurai-Sauce, Salat, Tomate, Gurke und Zwiebel";
  }
  if (category === "Getränke") description = "0,33 l";

  return {
    category,
    item_number: product.number,
    name: cleanText(product.name),
    description,
    price_cents: product.price_cents,
    menu_price_cents: product.menu_price_cents,
    allergens:
      product.number === "11" ? ["C", "E", "F", "H"] : product.allergen_codes,
    deposit_cents: category === "Getränke" ? 25 : 0,
    sort_order: sortOrder,
  };
});

const counts = Object.fromEntries(
  categoryOrder.map((category) => [
    category,
    products.filter((product) => product.category === category).length,
  ]),
);
const expectedCounts = {
  "Tasty Burger": 17,
  "Smash Burger": 2,
  "Kids Menü": 2,
  "Finger Food": 11,
  Getränke: 7,
  Dips: 8,
  Extras: 7,
};
if (
  products.length !== 54 ||
  JSON.stringify(counts) !== JSON.stringify(expectedCounts) ||
  products.some((product) => product.price_cents === null)
) {
  throw new Error("Menu source does not match the required 54-item inventory.");
}

const productsJson = JSON.stringify(products);
const migration = `-- Generated from data/mm_menu_extracted_corrected.json by scripts/generate-menu-migration.mjs.
-- Prices and deposits are integer EUR cents.

alter table public.locations
  add column if not exists halal boolean not null default false;

alter table public.menu_items
  add column if not exists item_number text,
  add column if not exists deposit_cents integer not null default 0
    check (deposit_cents >= 0);

alter table public.menu_items
  alter column allergens drop not null,
  alter column allergens drop default;

alter table public.options
  add column if not exists deposit_cents integer not null default 0
    check (deposit_cents >= 0),
  add column if not exists is_default boolean not null default false,
  add column if not exists sort_order integer not null default 0;

alter table public.option_groups
  add column if not exists required_if_option_id uuid,
  add column if not exists sort_order integer not null default 0;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'option_groups_required_if_option_id_fkey'
      and conrelid = 'public.option_groups'::regclass
  ) then
    alter table public.option_groups
      add constraint option_groups_required_if_option_id_fkey
      foreign key (required_if_option_id)
      references public.options(id)
      on delete set null;
  end if;
end;
$$;

create unique index if not exists menu_items_location_item_number_unique
  on public.menu_items (location_id, item_number)
  where item_number is not null;

create unique index if not exists menu_items_location_category_name_unnumbered_unique
  on public.menu_items (location_id, category_id, lower(name))
  where item_number is null;

create unique index if not exists option_groups_item_name_unique
  on public.option_groups (menu_item_id, lower(name));

create unique index if not exists options_group_name_unique
  on public.options (group_id, lower(name));

alter table public.orders
  add column if not exists deposit_cents integer not null default 0
    check (deposit_cents >= 0);

alter table public.order_items
  add column if not exists unit_deposit_cents_snapshot integer not null default 0
    check (unit_deposit_cents_snapshot >= 0),
  add column if not exists line_deposit_cents integer not null default 0
    check (line_deposit_cents >= 0);

do $$
declare
  total_constraint record;
begin
  for total_constraint in
    select conname
    from pg_constraint
    where conrelid = 'public.orders'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%total_cents%subtotal_cents%delivery_fee_cents%'
  loop
    execute format('alter table public.orders drop constraint %I', total_constraint.conname);
  end loop;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'orders_total_matches_components'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_total_matches_components
      check (total_cents = subtotal_cents + deposit_cents + delivery_fee_cents);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'order_items_deposit_matches_quantity'
      and conrelid = 'public.order_items'::regclass
  ) then
    alter table public.order_items
      add constraint order_items_deposit_matches_quantity
      check (line_deposit_cents = unit_deposit_cents_snapshot * quantity);
  end if;
end;
$$;

create or replace function private.calculate_order_total()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.type = 'pickup'::public.order_type then
    new.delivery_fee_cents := 0;
  end if;

  new.total_cents := new.subtotal_cents + new.deposit_cents + new.delivery_fee_cents;
  return new;
end;
$$;

drop trigger if exists calculate_order_total on public.orders;
create trigger calculate_order_total
  before insert or update of type, subtotal_cents, deposit_cents, delivery_fee_cents, total_cents
  on public.orders
  for each row execute function private.calculate_order_total();

drop table if exists mm_menu_import_products;
create temporary table mm_menu_import_products (
  category text not null,
  item_number text,
  name text not null,
  description text,
  price_cents integer not null,
  menu_price_cents integer,
  allergens text[],
  deposit_cents integer not null,
  sort_order integer not null
) on commit drop;

insert into mm_menu_import_products
select *
from jsonb_to_recordset($menu$${productsJson}$menu$::jsonb) as product(
  category text,
  item_number text,
  name text,
  description text,
  price_cents integer,
  menu_price_cents integer,
  allergens text[],
  deposit_cents integer,
  sort_order integer
);

do $$
declare
  target_location_id uuid;
  category_record record;
  product_record record;
  target_category_id uuid;
  target_item_id uuid;
  group_id uuid;
  menu_option_id uuid;
  option_record record;
  category_names constant text[] := array[
    'Tasty Burger',
    'Smash Burger',
    'Kids Menü',
    'Finger Food',
    'Getränke',
    'Dips',
    'Extras'
  ];
  dip_names constant text[] := array[
    'Hausgemacht',
    'Chili Cheese',
    'Heinz-Ketchup',
    'Heinz-Mayonnaise',
    'Aioli',
    'BBQ',
    'Jupie-Dip',
    'Sweet-chili-Dip'
  ];
  drink_names constant text[] := array[
    'Coca-Cola',
    'Coca-Cola Zero',
    'Fanta',
    'Mezzo Mix',
    'Fanta Exotic',
    'Fanta Mango',
    'Mineral Wasser'
  ];
begin
  select id into target_location_id
  from public.locations
  where slug = 'mm-burger-mengede';

  if target_location_id is null then
    raise exception 'Target location mm-burger-mengede does not exist.';
  end if;

  -- TODO: replace with real fee
  update public.locations
  set
    phone = '+4923162872087',
    pickup_enabled = true,
    delivery_enabled = true,
    delivery_fee_cents = 300,
    min_order_cents = 0,
    halal = true
  where id = target_location_id;

  delete from public.delivery_zones
  where location_id = target_location_id;

  delete from public.location_opening_hours
  where location_id = target_location_id;

  insert into public.location_opening_hours (
    location_id,
    weekday,
    open_time,
    close_time
  )
  values
    (target_location_id, 1, '16:00', '22:00'),
    (target_location_id, 3, '16:00', '22:00'),
    (target_location_id, 4, '16:00', '22:00'),
    (target_location_id, 5, '16:00', '22:00'),
    (target_location_id, 6, '13:00', '22:00'),
    (target_location_id, 0, '13:00', '22:00');

  update public.categories
  set is_active = false
  where location_id = target_location_id;

  for category_record in
    select category_name, ordinal * 10 as sort_order
    from unnest(category_names) with ordinality as category(category_name, ordinal)
  loop
    insert into public.categories (location_id, name, sort_order, is_active)
    values (
      target_location_id,
      category_record.category_name,
      category_record.sort_order,
      true
    )
    on conflict (location_id, name) do update set
      sort_order = excluded.sort_order,
      is_active = true;
  end loop;

  update public.menu_items
  set is_available = false
  where location_id = target_location_id;

  for product_record in
    select * from mm_menu_import_products order by category, sort_order
  loop
    select id into target_category_id
    from public.categories
    where location_id = target_location_id
      and name = product_record.category;

    if product_record.item_number is not null then
      insert into public.menu_items (
        location_id,
        category_id,
        item_number,
        name,
        description,
        price_cents,
        deposit_cents,
        image_url,
        allergens,
        additives,
        is_available,
        sort_order
      )
      values (
        target_location_id,
        target_category_id,
        product_record.item_number,
        product_record.name,
        product_record.description,
        product_record.price_cents,
        product_record.deposit_cents,
        null,
        product_record.allergens,
        '{}',
        true,
        product_record.sort_order
      )
      on conflict (location_id, item_number) where item_number is not null
      do update set
        category_id = excluded.category_id,
        name = excluded.name,
        description = excluded.description,
        price_cents = excluded.price_cents,
        deposit_cents = excluded.deposit_cents,
        image_url = excluded.image_url,
        allergens = excluded.allergens,
        additives = excluded.additives,
        is_available = excluded.is_available,
        sort_order = excluded.sort_order
      returning id into target_item_id;
    else
      insert into public.menu_items (
        location_id,
        category_id,
        item_number,
        name,
        description,
        price_cents,
        deposit_cents,
        image_url,
        allergens,
        additives,
        is_available,
        sort_order
      )
      values (
        target_location_id,
        target_category_id,
        null,
        product_record.name,
        product_record.description,
        product_record.price_cents,
        product_record.deposit_cents,
        null,
        product_record.allergens,
        '{}',
        true,
        product_record.sort_order
      )
      on conflict (location_id, category_id, (lower(name))) where item_number is null
      do update set
        description = excluded.description,
        price_cents = excluded.price_cents,
        deposit_cents = excluded.deposit_cents,
        image_url = excluded.image_url,
        allergens = excluded.allergens,
        additives = excluded.additives,
        is_available = excluded.is_available,
        sort_order = excluded.sort_order
      returning id into target_item_id;
    end if;
  end loop;

  delete from public.menu_items
  where location_id = target_location_id
    and not is_available;

  delete from public.categories
  where location_id = target_location_id
    and name <> all(category_names);

  -- Rebuild option groups for the imported items so reruns converge exactly.
  delete from public.option_groups
  where menu_item_id in (
    select id
    from public.menu_items
    where location_id = target_location_id
  );

  for product_record in
    select products.*, items.id as menu_item_id
    from mm_menu_import_products products
    join public.categories categories
      on categories.location_id = target_location_id
      and categories.name = products.category
    join public.menu_items items
      on items.location_id = target_location_id
      and items.category_id = categories.id
      and (
        (products.item_number is not null and items.item_number = products.item_number)
        or (
          products.item_number is null
          and items.item_number is null
          and lower(items.name) = lower(products.name)
        )
      )
    order by products.category, products.sort_order
  loop
    if product_record.category = 'Tasty Burger' then
      insert into public.option_groups (
        menu_item_id, name, min_select, max_select, sort_order
      ) values (
        product_record.menu_item_id, 'Menü?', 1, 1, 10
      ) returning id into group_id;

      insert into public.options (
        group_id, name, price_delta_cents, deposit_cents, is_available, is_default, sort_order
      ) values (
        group_id, 'Nur Burger', 0, 0, true, true, 10
      );

      insert into public.options (
        group_id, name, price_delta_cents, deposit_cents, is_available, is_default, sort_order
      ) values (
        group_id,
        'Als Menü',
        product_record.menu_price_cents - product_record.price_cents,
        0,
        true,
        false,
        20
      ) returning id into menu_option_id;

      insert into public.option_groups (
        menu_item_id, name, min_select, max_select, required_if_option_id, sort_order
      ) values (
        product_record.menu_item_id, 'Beilage', 1, 1, menu_option_id, 20
      ) returning id into group_id;

      insert into public.options (
        group_id, name, price_delta_cents, deposit_cents, is_available, is_default, sort_order
      ) values
        (group_id, 'Pommes', 0, 0, true, false, 10),
        (group_id, 'Twister', 0, 0, true, false, 20),
        (group_id, 'Süßkartoffeln', 100, 0, true, false, 30);

      insert into public.option_groups (
        menu_item_id, name, min_select, max_select, required_if_option_id, sort_order
      ) values (
        product_record.menu_item_id, 'Dip', 1, 1, menu_option_id, 30
      ) returning id into group_id;

      for option_record in
        select option_name, ordinal * 10 as sort_order
        from unnest(dip_names) with ordinality as dip(option_name, ordinal)
      loop
        insert into public.options (
          group_id, name, price_delta_cents, deposit_cents, is_available, is_default, sort_order
        ) values (
          group_id,
          option_record.option_name,
          0,
          0,
          true,
          false,
          option_record.sort_order
        );
      end loop;

      insert into public.option_groups (
        menu_item_id, name, min_select, max_select, required_if_option_id, sort_order
      ) values (
        product_record.menu_item_id, 'Getränk', 1, 1, menu_option_id, 40
      ) returning id into group_id;

      for option_record in
        select option_name, ordinal * 10 as sort_order
        from unnest(drink_names) with ordinality as drink(option_name, ordinal)
      loop
        insert into public.options (
          group_id, name, price_delta_cents, deposit_cents, is_available, is_default, sort_order
        ) values (
          group_id,
          option_record.option_name,
          0,
          25,
          true,
          false,
          option_record.sort_order
        );
      end loop;
    end if;

    if product_record.category in ('Tasty Burger', 'Smash Burger') then
      insert into public.option_groups (
        menu_item_id, name, min_select, max_select, sort_order
      ) values (
        product_record.menu_item_id, 'Extras', 0, 7, 50
      ) returning id into group_id;

      for option_record in
        select name, price_cents, sort_order
        from mm_menu_import_products
        where category = 'Extras'
        order by sort_order
      loop
        insert into public.options (
          group_id, name, price_delta_cents, deposit_cents, is_available, is_default, sort_order
        ) values (
          group_id,
          option_record.name,
          option_record.price_cents,
          0,
          true,
          false,
          option_record.sort_order
        );
      end loop;
    end if;

    if product_record.category = 'Kids Menü'
      and product_record.name = 'Kids Chicken Nuggets'
    then
      insert into public.option_groups (
        menu_item_id, name, min_select, max_select, sort_order
      ) values (
        product_record.menu_item_id, 'Dip', 1, 1, 10
      ) returning id into group_id;

      for option_record in
        select option_name, ordinal * 10 as sort_order
        from unnest(dip_names) with ordinality as dip(option_name, ordinal)
      loop
        insert into public.options (
          group_id, name, price_delta_cents, deposit_cents, is_available, is_default, sort_order
        ) values (
          group_id,
          option_record.option_name,
          0,
          0,
          true,
          false,
          option_record.sort_order
        );
      end loop;
    end if;
  end loop;

  if (select count(*) from public.menu_items where location_id = target_location_id) <> 54 then
    raise exception 'Menu import validation failed: expected 54 items.';
  end if;

  if exists (
    with expected as (
      select category, count(*)::bigint as item_count
      from mm_menu_import_products
      group by category
    ), actual as (
      select categories.name as category, count(items.id)::bigint as item_count
      from public.categories categories
      left join public.menu_items items on items.category_id = categories.id
      where categories.location_id = target_location_id
        and categories.is_active
      group by categories.name
    )
    select 1
    from expected
    full join actual using (category)
    where expected.item_count is distinct from actual.item_count
  ) then
    raise exception 'Menu import validation failed: category counts differ.';
  end if;

  if (
    select count(*)
    from public.option_groups groups
    join public.menu_items items on items.id = groups.menu_item_id
    where items.location_id = target_location_id
      and groups.name = 'Menü?'
  ) <> 17 then
    raise exception 'Menu import validation failed: expected 17 menu groups.';
  end if;

  if exists (
    select 1
    from mm_menu_import_products products
    join public.menu_items items
      on items.location_id = target_location_id
      and items.item_number = products.item_number
    join public.option_groups groups
      on groups.menu_item_id = items.id
      and groups.name = 'Menü?'
    join public.options menu_options
      on menu_options.group_id = groups.id
      and menu_options.name = 'Als Menü'
    where products.category = 'Tasty Burger'
      and menu_options.price_delta_cents
        <> products.menu_price_cents - products.price_cents
  ) then
    raise exception 'Menu import validation failed: menu price delta differs.';
  end if;

  if (
    select count(*)
    from mm_menu_import_products products
    join public.menu_items items
      on items.location_id = target_location_id
      and items.item_number = products.item_number
    join public.option_groups groups
      on groups.menu_item_id = items.id
      and groups.name = 'Menü?'
    join public.options menu_options
      on menu_options.group_id = groups.id
      and menu_options.name = 'Als Menü'
    where products.category = 'Tasty Burger'
  ) <> 17 then
    raise exception 'Menu import validation failed: expected 17 menu price options.';
  end if;

  if exists (
    select 1
    from public.menu_items
    where location_id = target_location_id
      and is_available
      and price_cents is null
  ) then
    raise exception 'Menu import validation failed: active item with null price.';
  end if;
end;
$$;

comment on column public.locations.halal is
  'When true, public storefronts display the Halal designation.';
comment on column public.menu_items.item_number is
  'Printed menu number shown in the storefront and on kitchen tickets.';
comment on column public.menu_items.deposit_cents is
  'Refundable deposit charged separately from price_cents.';
comment on column public.options.deposit_cents is
  'Refundable deposit charged separately from price_delta_cents.';
comment on column public.options.is_default is
  'Preselected storefront option when its option group first becomes visible.';
comment on column public.option_groups.required_if_option_id is
  'Makes this group visible and required only when the referenced option is selected.';
comment on column public.orders.deposit_cents is
  'Refundable deposit total shown separately from subtotal_cents.';
comment on column public.order_items.unit_deposit_cents_snapshot is
  'Per-unit refundable deposit snapshot, separate from the item price snapshot.';
comment on column public.order_items.line_deposit_cents is
  'Refundable deposit total for this order line.';
`;

await writeFile(
  "supabase/migrations/20261215000200_import_real_menu.sql",
  migration,
);
