create type public.privacy_request_type as enum ('export', 'deletion');
create type public.privacy_request_status as enum ('pending', 'completed', 'failed');

create table public.saved_delivery_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (length(trim(label)) between 1 and 60),
  full_name text not null check (length(trim(full_name)) between 2 and 120),
  address_line1 text not null check (length(trim(address_line1)) between 3 and 160),
  address_line2 text,
  postal_code text not null check (length(trim(postal_code)) between 3 and 10),
  city text not null check (length(trim(city)) between 2 and 120),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index saved_delivery_addresses_one_default
  on public.saved_delivery_addresses (user_id)
  where is_default;
create index saved_delivery_addresses_user_idx
  on public.saved_delivery_addresses (user_id, created_at);

create table public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email_hash text not null check (length(email_hash) = 64),
  type public.privacy_request_type not null,
  status public.privacy_request_status not null default 'pending',
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index privacy_requests_user_idx
  on public.privacy_requests (user_id, created_at desc)
  where user_id is not null;

alter table public.orders
  add column if not exists anonymized_at timestamptz;

comment on table public.privacy_requests is
  'Audit trail for GDPR export and deletion requests. The one-way email hash remains after account deletion.';
comment on column public.orders.anonymized_at is
  'Set when personal customer data is removed while the financial order record is retained.';

do $$
declare
  constraint_row record;
begin
  for constraint_row in
    select conname
    from pg_constraint
    where conrelid = 'public.orders'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%delivery_address_line1%'
  loop
    execute format('alter table public.orders drop constraint %I', constraint_row.conname);
  end loop;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.orders'::regclass
      and conname = 'orders_delivery_address_or_anonymized'
  ) then
    alter table public.orders
      add constraint orders_delivery_address_or_anonymized check (
        type = 'pickup'::public.order_type
        or anonymized_at is not null
        or (
          delivery_address_line1 is not null
          and delivery_postal_code is not null
          and delivery_city is not null
        )
      );
  end if;
end;
$$;

create or replace function private.prepare_saved_address()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.is_default then
    update public.saved_delivery_addresses
    set is_default = false, updated_at = now()
    where user_id = new.user_id
      and id is distinct from new.id
      and is_default;
  elsif tg_op = 'INSERT' and not exists (
    select 1 from public.saved_delivery_addresses where user_id = new.user_id
  ) then
    new.is_default := true;
  end if;
  return new;
end;
$$;

create trigger prepare_saved_address
  before insert or update on public.saved_delivery_addresses
  for each row execute function private.prepare_saved_address();

create or replace function private.keep_saved_address_default()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.is_default then
    update public.saved_delivery_addresses
    set is_default = true
    where id = (
      select id from public.saved_delivery_addresses
      where user_id = old.user_id
      order by created_at
      limit 1
    );
  end if;
  return old;
end;
$$;

create trigger keep_saved_address_default
  after delete on public.saved_delivery_addresses
  for each row execute function private.keep_saved_address_default();

alter table public.saved_delivery_addresses enable row level security;
alter table public.privacy_requests enable row level security;

create policy saved_addresses_own_read
  on public.saved_delivery_addresses for select to authenticated
  using (user_id = (select auth.uid()));
create policy saved_addresses_own_insert
  on public.saved_delivery_addresses for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy saved_addresses_own_update
  on public.saved_delivery_addresses for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy saved_addresses_own_delete
  on public.saved_delivery_addresses for delete to authenticated
  using (user_id = (select auth.uid()));

create policy privacy_requests_own_read
  on public.privacy_requests for select to authenticated
  using (user_id = (select auth.uid()));
create policy privacy_requests_own_insert
  on public.privacy_requests for insert to authenticated
  with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.saved_delivery_addresses to authenticated;
grant select, insert on public.privacy_requests to authenticated;

create or replace function public.delete_account_data(
  p_user_id uuid,
  p_email_hash text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if length(p_email_hash) <> 64 then
    raise exception 'Invalid email hash.' using errcode = '22023';
  end if;

  insert into public.privacy_requests (
    user_id, email_hash, type, status, completed_at
  ) values (
    p_user_id,
    p_email_hash,
    'deletion'::public.privacy_request_type,
    'completed'::public.privacy_request_status,
    now()
  );

  update public.order_items
  set note = null
  where order_id in (
    select id from public.orders where user_id = p_user_id
  );

  update public.orders
  set user_id = null,
      guest_name = null,
      guest_email = null,
      guest_phone = null,
      guest_token = null,
      delivery_address_line1 = null,
      delivery_address_line2 = null,
      delivery_postal_code = null,
      delivery_city = null,
      notes = null,
      anonymized_at = now()
  where user_id = p_user_id;

  delete from auth.users where id = p_user_id;
end;
$$;

revoke all on function public.delete_account_data(uuid, text) from public, anon, authenticated;
grant execute on function public.delete_account_data(uuid, text) to service_role;
