alter table public.orders
  add column if not exists cancellation_reason text,
  add column if not exists status_changed_by uuid references auth.users(id) on delete set null;

alter table public.order_status_history
  add column if not exists reason text;

comment on column public.orders.cancellation_reason is
  'Required explanation for a cancelled order and copied into status history.';
comment on column public.orders.status_changed_by is
  'Last staff user who changed the status; used by the immutable status-history trigger.';
comment on column public.order_status_history.reason is
  'Optional status explanation, currently required for cancellation.';

create or replace function private.validate_order_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  allowed boolean := false;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  allowed := case old.status
    when 'pending_payment'::public.order_status then
      new.status in ('new'::public.order_status, 'cancelled'::public.order_status)
    when 'new'::public.order_status then
      new.status in ('accepted'::public.order_status, 'cancelled'::public.order_status)
    when 'accepted'::public.order_status then
      new.status in ('preparing'::public.order_status, 'cancelled'::public.order_status)
    when 'preparing'::public.order_status then
      new.status in ('ready'::public.order_status, 'cancelled'::public.order_status)
    when 'ready'::public.order_status then
      new.status = 'cancelled'::public.order_status
      or (new.type = 'pickup'::public.order_type and new.status = 'completed'::public.order_status)
      or (new.type = 'delivery'::public.order_type and new.status = 'out_for_delivery'::public.order_status)
    when 'out_for_delivery'::public.order_status then
      new.status in ('completed'::public.order_status, 'cancelled'::public.order_status)
    else false
  end;

  if not allowed then
    raise exception 'Invalid order status transition: % -> %', old.status, new.status
      using errcode = '23514';
  end if;

  if new.status = 'cancelled'::public.order_status
    and length(trim(coalesce(new.cancellation_reason, ''))) < 3
  then
    raise exception 'A cancellation reason is required.' using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists validate_order_status_transition on public.orders;
create trigger validate_order_status_transition
  before update of status on public.orders
  for each row execute function private.validate_order_status_transition();

create or replace function private.record_order_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status, changed_by, reason)
    values (
      new.id,
      new.status,
      coalesce(new.status_changed_by, (select auth.uid())),
      case when new.status = 'cancelled'::public.order_status
        then new.cancellation_reason else null end
    );
  end if;

  return new;
end;
$$;

drop policy if exists order_status_history_customer_read on public.order_status_history;
create policy order_status_history_customer_read
  on public.order_status_history for select
  to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_status_history.order_id
        and orders.user_id = (select auth.uid())
    )
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end;
$$;
