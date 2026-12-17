create or replace function private.validate_order_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  allowed boolean := false;
  completed_at timestamptz;
  previous_status public.order_status;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if old.status = 'completed'::public.order_status then
    select changed_at
    into completed_at
    from public.order_status_history
    where order_id = old.id
      and status = 'completed'::public.order_status
    order by changed_at desc
    limit 1;

    select status
    into previous_status
    from public.order_status_history
    where order_id = old.id
      and changed_at < completed_at
    order by changed_at desc
    limit 1;

    allowed := completed_at >= now() - interval '5 minutes'
      and new.status = previous_status
      and (
        (old.type = 'pickup'::public.order_type
          and previous_status = 'ready'::public.order_status)
        or (old.type = 'delivery'::public.order_type
          and previous_status = 'out_for_delivery'::public.order_status)
      );
  else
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
        or (new.type = 'pickup'::public.order_type
          and new.status = 'completed'::public.order_status)
        or (new.type = 'delivery'::public.order_type
          and new.status = 'out_for_delivery'::public.order_status)
      when 'out_for_delivery'::public.order_status then
        new.status in ('completed'::public.order_status, 'cancelled'::public.order_status)
      else false
    end;
  end if;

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

comment on function private.validate_order_status_transition() is
  'Enforces the order workflow and permits only the immediately previous ready/dispatch status for five minutes after completion.';
