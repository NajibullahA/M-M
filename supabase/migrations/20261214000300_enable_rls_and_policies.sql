alter table public.locations enable row level security;
alter table public.location_opening_hours enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.profiles enable row level security;
alter table public.location_staff enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.option_groups enable row level security;
alter table public.options enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payments enable row level security;

-- Locations: public catalog rows are visible, while staff can see assigned rows.
create policy locations_public_read
  on public.locations for select
  to anon, authenticated
  using (is_active and archived_at is null);

create policy locations_staff_read
  on public.locations for select
  to authenticated
  using (private.has_location_access(id));

create policy locations_owner_insert
  on public.locations for insert
  to authenticated
  with check ((select private.is_owner()));

create policy locations_staff_update
  on public.locations for update
  to authenticated
  using (private.has_location_access(id))
  with check (private.has_location_access(id));

-- Opening hours are public only when their location is publicly active.
create policy opening_hours_public_read
  on public.location_opening_hours for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.locations
      where locations.id = location_opening_hours.location_id
        and locations.is_active
        and locations.archived_at is null
    )
  );

create policy opening_hours_staff_manage
  on public.location_opening_hours for all
  to authenticated
  using (private.has_location_access(location_id))
  with check (private.has_location_access(location_id));

-- Delivery zones are intentionally public so the storefront can check coverage.
create policy delivery_zones_public_read
  on public.delivery_zones for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.locations
      where locations.id = delivery_zones.location_id
        and locations.is_active
        and locations.archived_at is null
    )
  );

create policy delivery_zones_staff_manage
  on public.delivery_zones for all
  to authenticated
  using (private.has_location_access(location_id))
  with check (private.has_location_access(location_id));

-- Profiles are private. Users can maintain their contact data; a trigger protects roles.
create policy profiles_own_read
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy profiles_owner_read
  on public.profiles for select
  to authenticated
  using ((select private.is_owner()));

create policy profiles_own_update
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy profiles_owner_update
  on public.profiles for update
  to authenticated
  using ((select private.is_owner()))
  with check ((select private.is_owner()));

-- Only owners can view or change branch assignments.
create policy location_staff_own_read
  on public.location_staff for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy location_staff_owner_manage
  on public.location_staff for all
  to authenticated
  using ((select private.is_owner()))
  with check ((select private.is_owner()));

-- Public menu catalog.
create policy categories_public_read
  on public.categories for select
  to anon, authenticated
  using (
    is_active
    and exists (
      select 1 from public.locations
      where locations.id = categories.location_id
        and locations.is_active
        and locations.archived_at is null
    )
  );

create policy categories_staff_manage
  on public.categories for all
  to authenticated
  using (private.has_location_access(location_id))
  with check (private.has_location_access(location_id));

create policy menu_items_public_read
  on public.menu_items for select
  to anon, authenticated
  using (
    is_available
    and exists (
      select 1
      from public.categories
      join public.locations on locations.id = categories.location_id
      where categories.id = menu_items.category_id
        and categories.location_id = menu_items.location_id
        and categories.is_active
        and locations.is_active
        and locations.archived_at is null
    )
  );

create policy menu_items_staff_manage
  on public.menu_items for all
  to authenticated
  using (private.has_location_access(location_id))
  with check (private.has_location_access(location_id));

create policy option_groups_public_read
  on public.option_groups for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.menu_items
      join public.categories on categories.id = menu_items.category_id
        and categories.location_id = menu_items.location_id
      join public.locations on locations.id = menu_items.location_id
      where menu_items.id = option_groups.menu_item_id
        and menu_items.is_available
        and categories.is_active
        and locations.is_active
        and locations.archived_at is null
    )
  );

create policy option_groups_staff_manage
  on public.option_groups for all
  to authenticated
  using (
    exists (
      select 1 from public.menu_items
      where menu_items.id = option_groups.menu_item_id
        and private.has_location_access(menu_items.location_id)
    )
  )
  with check (
    exists (
      select 1 from public.menu_items
      where menu_items.id = option_groups.menu_item_id
        and private.has_location_access(menu_items.location_id)
    )
  );

create policy options_public_read
  on public.options for select
  to anon, authenticated
  using (
    is_available
    and exists (
      select 1
      from public.option_groups
      join public.menu_items on menu_items.id = option_groups.menu_item_id
      join public.categories on categories.id = menu_items.category_id
        and categories.location_id = menu_items.location_id
      join public.locations on locations.id = menu_items.location_id
      where option_groups.id = options.group_id
        and menu_items.is_available
        and categories.is_active
        and locations.is_active
        and locations.archived_at is null
    )
  );

create policy options_staff_manage
  on public.options for all
  to authenticated
  using (
    exists (
      select 1
      from public.option_groups
      join public.menu_items on menu_items.id = option_groups.menu_item_id
      where option_groups.id = options.group_id
        and private.has_location_access(menu_items.location_id)
    )
  )
  with check (
    exists (
      select 1
      from public.option_groups
      join public.menu_items on menu_items.id = option_groups.menu_item_id
      where option_groups.id = options.group_id
        and private.has_location_access(menu_items.location_id)
    )
  );

-- Guests deliberately receive no policies on any order-related table.
create policy orders_customer_read
  on public.orders for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy orders_staff_read
  on public.orders for select
  to authenticated
  using (private.has_location_access(location_id));

create policy orders_staff_insert
  on public.orders for insert
  to authenticated
  with check (private.has_location_access(location_id));

create policy orders_staff_update
  on public.orders for update
  to authenticated
  using (private.has_location_access(location_id))
  with check (private.has_location_access(location_id));

create policy order_items_customer_read
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
        and orders.user_id = (select auth.uid())
    )
  );

create policy order_items_staff_manage
  on public.order_items for all
  to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
        and private.has_location_access(orders.location_id)
    )
  )
  with check (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
        and private.has_location_access(orders.location_id)
    )
  );

-- Status history is written by the order-status trigger and is immutable via the API.
create policy order_status_history_staff_read
  on public.order_status_history for select
  to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_status_history.order_id
        and private.has_location_access(orders.location_id)
    )
  );

-- Payment writes will normally use the server-only service role once Stripe is added.
create policy payments_staff_read
  on public.payments for select
  to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = payments.order_id
        and private.has_location_access(orders.location_id)
    )
  );

create policy payments_staff_insert
  on public.payments for insert
  to authenticated
  with check (
    exists (
      select 1 from public.orders
      where orders.id = payments.order_id
        and private.has_location_access(orders.location_id)
    )
  );

create policy payments_staff_update
  on public.payments for update
  to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = payments.order_id
        and private.has_location_access(orders.location_id)
    )
  )
  with check (
    exists (
      select 1 from public.orders
      where orders.id = payments.order_id
        and private.has_location_access(orders.location_id)
    )
  );
