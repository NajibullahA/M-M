create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create or replace function private.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'owner'::public.user_role
  );
$$;

create or replace function private.has_location_access(target_location_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select private.is_owner())
    or exists (
      select 1
      from public.location_staff
      join public.profiles on profiles.id = location_staff.user_id
      where location_staff.user_id = (select auth.uid())
        and location_staff.location_id = target_location_id
        and profiles.role = 'manager'::public.user_role
    );
$$;

comment on function private.is_owner() is
  'RLS helper: true when the authenticated user has the owner role.';
comment on function private.has_location_access(uuid) is
  'RLS helper: true for owners or staff assigned to the given location.';

revoke all on function private.is_owner() from public;
revoke all on function private.has_location_access(uuid) from public;
grant execute on function private.is_owner() to authenticated, service_role;
grant execute on function private.has_location_access(uuid) to authenticated, service_role;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.guard_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
    and current_user not in ('postgres', 'service_role', 'supabase_admin')
    and not (select private.is_owner())
  then
    raise exception 'Only owners can change profile roles.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger guard_profile_role
  before update of role on public.profiles
  for each row execute function private.guard_profile_role();

create or replace function private.guard_location_archive()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.archived_at is distinct from old.archived_at
    and current_user not in ('postgres', 'service_role', 'supabase_admin')
    and not (select private.is_owner())
  then
    raise exception 'Only owners can archive or restore locations.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger guard_location_archive
  before update of archived_at on public.locations
  for each row execute function private.guard_location_archive();

create or replace function private.ensure_location_staff_manager()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.profiles
    where id = new.user_id
      and role = 'manager'::public.user_role
  ) then
    raise exception 'Only manager profiles can be assigned to locations.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger ensure_location_staff_manager
  before insert or update of user_id on public.location_staff
  for each row execute function private.ensure_location_staff_manager();

create or replace function private.prepare_guest_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id is null then
    if nullif(trim(new.guest_email), '') is null
      or nullif(trim(new.guest_name), '') is null
      or nullif(trim(new.guest_phone), '') is null
    then
      raise exception 'Guest name, email, and phone are required.'
        using errcode = '23514';
    end if;

    if tg_op = 'INSERT' or old.user_id is not null then
      new.guest_token := encode(extensions.gen_random_bytes(32), 'hex');
    else
      new.guest_token := old.guest_token;
    end if;
  else
    new.guest_token := null;
  end if;

  return new;
end;
$$;

create trigger prepare_guest_order
  before insert or update of user_id, guest_email, guest_name, guest_phone, guest_token
  on public.orders
  for each row execute function private.prepare_guest_order();

create or replace function private.prepare_order_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  location_slug text;
  location_code text;
  next_number integer;
begin
  if new.order_date is null then
    new.order_date := (now() at time zone 'Europe/Berlin')::date;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.location_id::text || new.order_date::text, 0)
  );

  select slug
  into location_slug
  from public.locations
  where id = new.location_id;

  if location_slug is null then
    raise exception 'Unknown location.' using errcode = '23503';
  end if;

  location_code := upper(left(regexp_replace(location_slug, '[^a-zA-Z0-9]', '', 'g'), 3));

  select count(*)::integer + 1
  into next_number
  from public.orders
  where location_id = new.location_id
    and order_date = new.order_date;

  new.order_number := format(
    '%s-%s-%s',
    location_code,
    to_char(new.order_date, 'YYMMDD'),
    lpad(next_number::text, 4, '0')
  );

  return new;
end;
$$;

create trigger prepare_order_number
  before insert on public.orders
  for each row execute function private.prepare_order_number();

create or replace function private.calculate_order_total()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.type = 'pickup'::public.order_type then
    new.delivery_fee_cents := 0;
  end if;

  new.total_cents := new.subtotal_cents + new.delivery_fee_cents;
  return new;
end;
$$;

create trigger calculate_order_total
  before insert or update of type, subtotal_cents, delivery_fee_cents, total_cents
  on public.orders
  for each row execute function private.calculate_order_total();

create or replace function private.validate_order_item_location()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  order_location_id uuid;
  item_location_id uuid;
begin
  if new.menu_item_id is null then
    return new;
  end if;

  select location_id into order_location_id
  from public.orders
  where id = new.order_id;

  select location_id into item_location_id
  from public.menu_items
  where id = new.menu_item_id;

  if order_location_id is null or item_location_id is null
    or order_location_id <> item_location_id
  then
    raise exception 'Order items must belong to the order location.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger validate_order_item_location
  before insert or update of order_id, menu_item_id on public.order_items
  for each row execute function private.validate_order_item_location();

create or replace function private.record_order_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status, changed_by)
    values (new.id, new.status, (select auth.uid()));
  end if;

  return new;
end;
$$;

create trigger record_order_status
  after insert or update of status on public.orders
  for each row execute function private.record_order_status();

revoke all on all functions in schema private from public;
