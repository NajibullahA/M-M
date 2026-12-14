create extension if not exists pgcrypto with schema extensions;

create type public.user_role as enum ('customer', 'manager', 'owner');
create type public.order_type as enum ('pickup', 'delivery');
create type public.order_status as enum (
  'pending_payment',
  'new',
  'accepted',
  'preparing',
  'ready',
  'out_for_delivery',
  'completed',
  'cancelled'
);
create type public.payment_status as enum ('unpaid', 'paid', 'refunded', 'failed');
create type public.payment_provider as enum ('stripe');
create type public.payment_record_status as enum (
  'pending',
  'succeeded',
  'failed',
  'refunded'
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) > 0),
  address_line1 text not null,
  address_line2 text,
  postal_code text not null,
  city text not null,
  country_code text not null default 'DE' check (length(country_code) = 2),
  phone text,
  email text,
  is_active boolean not null default true,
  accepts_orders boolean not null default false,
  pickup_enabled boolean not null default true,
  delivery_enabled boolean not null default false,
  min_order_cents integer not null default 0 check (min_order_cents >= 0),
  delivery_fee_cents integer not null default 0 check (delivery_fee_cents >= 0),
  estimated_prep_minutes integer not null default 20 check (estimated_prep_minutes > 0),
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.location_opening_hours (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  open_time time not null,
  close_time time not null,
  created_at timestamptz not null default now(),
  unique (location_id, weekday, open_time, close_time),
  check (open_time <> close_time)
);

comment on table public.location_opening_hours is
  'Local opening-hour ranges interpreted in Europe/Berlin; multiple ranges per weekday are allowed.';
comment on column public.location_opening_hours.weekday is
  'Day of week where 0 is Sunday and 6 is Saturday.';

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  postal_code text not null,
  min_order_cents integer check (min_order_cents is null or min_order_cents >= 0),
  fee_cents integer not null default 0 check (fee_cents >= 0),
  created_at timestamptz not null default now(),
  unique (location_id, postal_code)
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table public.location_staff (
  user_id uuid not null references public.profiles(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, location_id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, location_id),
  unique (location_id, name)
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  category_id uuid not null,
  name text not null check (length(trim(name)) > 0),
  description text,
  price_cents integer not null check (price_cents >= 0),
  image_url text,
  allergens text[] not null default '{}',
  additives text[] not null default '{}',
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, location_id),
  constraint menu_items_category_location_fkey
    foreign key (category_id, location_id)
    references public.categories(id, location_id)
    on delete cascade
);

create table public.option_groups (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  min_select integer not null default 0 check (min_select >= 0),
  max_select integer not null default 1 check (max_select > 0),
  created_at timestamptz not null default now(),
  check (min_select <= max_select)
);

create table public.options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.option_groups(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  price_delta_cents integer not null default 0 check (price_delta_cents >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null default '' check (length(order_number) > 0),
  order_date date not null default ((now() at time zone 'Europe/Berlin')::date),
  location_id uuid not null references public.locations(id),
  user_id uuid references auth.users(id) on delete restrict,
  guest_email text,
  guest_name text,
  guest_phone text,
  guest_token text unique,
  type public.order_type not null,
  delivery_address_line1 text,
  delivery_address_line2 text,
  delivery_postal_code text,
  delivery_city text,
  status public.order_status not null default 'pending_payment',
  payment_status public.payment_status not null default 'unpaid',
  subtotal_cents integer not null default 0 check (subtotal_cents >= 0),
  delivery_fee_cents integer not null default 0 check (delivery_fee_cents >= 0),
  total_cents integer not null default 0 check (total_cents >= 0),
  notes text,
  requested_time timestamptz,
  created_at timestamptz not null default now(),
  unique (id, location_id),
  unique (location_id, order_date, order_number),
  check (total_cents = subtotal_cents + delivery_fee_cents),
  check (
    (type = 'pickup')
    or (
      type = 'delivery'
      and delivery_address_line1 is not null
      and delivery_postal_code is not null
      and delivery_city is not null
    )
  )
);

comment on column public.orders.order_date is
  'Calendar date in Europe/Berlin, used to scope human-friendly order numbers.';

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  name_snapshot text not null,
  unit_price_cents_snapshot integer not null check (unit_price_cents_snapshot >= 0),
  quantity integer not null check (quantity > 0),
  options_snapshot jsonb not null default '[]'::jsonb,
  line_total_cents integer not null check (line_total_cents >= 0),
  created_at timestamptz not null default now(),
  check (jsonb_typeof(options_snapshot) = 'array'),
  check (line_total_cents >= unit_price_cents_snapshot * quantity)
);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status not null,
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  provider public.payment_provider not null,
  provider_payment_id text not null,
  amount_cents integer not null check (amount_cents >= 0),
  status public.payment_record_status not null default 'pending',
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (provider, provider_payment_id),
  check (jsonb_typeof(raw) = 'object')
);

create index locations_public_catalog_idx
  on public.locations (is_active, archived_at);
create index location_opening_hours_location_idx
  on public.location_opening_hours (location_id, weekday);
create index delivery_zones_location_idx
  on public.delivery_zones (location_id);
create index location_staff_location_idx
  on public.location_staff (location_id, user_id);
create index categories_location_idx
  on public.categories (location_id, is_active, sort_order);
create index menu_items_location_idx
  on public.menu_items (location_id, is_available, sort_order);
create index menu_items_category_idx
  on public.menu_items (category_id);
create index option_groups_menu_item_idx
  on public.option_groups (menu_item_id);
create index options_group_idx
  on public.options (group_id, is_available);
create index orders_location_created_idx
  on public.orders (location_id, created_at desc);
create index orders_user_idx
  on public.orders (user_id)
  where user_id is not null;
create index order_items_order_idx
  on public.order_items (order_id);
create index order_items_menu_item_idx
  on public.order_items (menu_item_id)
  where menu_item_id is not null;
create index order_status_history_order_idx
  on public.order_status_history (order_id, changed_at desc);
create index payments_order_idx
  on public.payments (order_id);
