-- RLS policies restrict these reads; table privileges are required in addition.
grant select on table
  public.locations,
  public.location_opening_hours,
  public.delivery_zones,
  public.categories,
  public.menu_items,
  public.option_groups,
  public.options
to anon, authenticated;

-- Reuse the original DUMMY seed row when it exists under its former slug.
update public.locations
set slug = 'mm-burger-mengede'
where slug = 'mengede'
  and not exists (
    select 1
    from public.locations
    where slug = 'mm-burger-mengede'
  );

do $$
declare
  primary_location_id uuid;
begin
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
    archived_at,
    accepts_orders,
    pickup_enabled,
    delivery_enabled,
    min_order_cents,
    delivery_fee_cents,
    estimated_prep_minutes
  )
  values (
    coalesce(
      (
        select id
        from public.locations
        where slug = 'mm-burger-mengede'
      ),
      '11111111-1111-4111-8111-111111111111'::uuid
    ),
    'mm-burger-mengede',
    'M&M Burger',
    'Am Amtshaus 13',
    'Mengede',
    '44359',
    'Dortmund',
    'DE',
    '0231 62872087',
    true,
    null,
    true,
    true,
    false,
    0,
    0,
    20
  )
  on conflict (slug) do update set
    name = excluded.name,
    address_line1 = excluded.address_line1,
    address_line2 = excluded.address_line2,
    postal_code = excluded.postal_code,
    city = excluded.city,
    country_code = excluded.country_code,
    phone = excluded.phone,
    is_active = excluded.is_active,
    archived_at = excluded.archived_at,
    accepts_orders = excluded.accepts_orders,
    pickup_enabled = excluded.pickup_enabled,
    delivery_enabled = excluded.delivery_enabled,
    min_order_cents = excluded.min_order_cents,
    delivery_fee_cents = excluded.delivery_fee_cents,
    estimated_prep_minutes = excluded.estimated_prep_minutes
  returning id into primary_location_id;

  delete from public.location_opening_hours
  where location_id = primary_location_id;

  -- TODO: Placeholder hours. Confirm them with the owner and later maintain them in the admin panel.
  insert into public.location_opening_hours (
    location_id,
    weekday,
    open_time,
    close_time
  )
  select primary_location_id, weekday, '16:00'::time, '22:00'::time
  from generate_series(0, 6) as weekdays(weekday);
end;
$$;

-- Keep the multi-branch records, but hide the example branch and its DUMMY menu.
update public.locations
set
  is_active = false,
  accepts_orders = false,
  archived_at = coalesce(archived_at, now())
where slug = 'beispiel-filiale-2'
   or name = 'Beispiel Filiale 2';

update public.categories
set is_active = false
where location_id in (
  select id
  from public.locations
  where slug = 'beispiel-filiale-2'
     or name = 'Beispiel Filiale 2'
);

update public.menu_items
set is_available = false
where location_id in (
  select id
  from public.locations
  where slug = 'beispiel-filiale-2'
     or name = 'Beispiel Filiale 2'
);

update public.options
set is_available = false
where group_id in (
  select option_groups.id
  from public.option_groups
  join public.menu_items on menu_items.id = option_groups.menu_item_id
  join public.locations on locations.id = menu_items.location_id
  where locations.slug = 'beispiel-filiale-2'
     or locations.name = 'Beispiel Filiale 2'
);

-- If both the old and new primary slugs existed, keep the legacy row out of public results.
update public.locations
set
  is_active = false,
  accepts_orders = false,
  archived_at = coalesce(archived_at, now())
where slug = 'mengede';
