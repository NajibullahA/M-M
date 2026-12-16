create or replace function private.enqueue_order_emails()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  email_event public.order_email_event;
  branch_email text;
begin
  if tg_op = 'INSERT' then
    email_event := 'order_received'::public.order_email_event;
  elsif new.status is distinct from old.status then
    email_event := case
      when new.status = 'ready'::public.order_status
        and new.type = 'pickup'::public.order_type
        then 'ready'::public.order_email_event
      when new.status = 'out_for_delivery'::public.order_status
        then 'out_for_delivery'::public.order_email_event
      when new.status = 'cancelled'::public.order_status
        then 'cancelled'::public.order_email_event
      else null
    end;
  end if;

  if email_event is null then
    return new;
  end if;

  if length(trim(coalesce(new.guest_email, ''))) > 3 then
    insert into public.order_email_outbox (
      order_id, event, recipient_kind, recipient_email, available_at
    ) values (
      new.id,
      email_event,
      'customer'::public.email_recipient_kind,
      lower(trim(new.guest_email)),
      case when tg_op = 'INSERT' then now() + interval '10 seconds' else now() end
    ) on conflict (order_id, event, recipient_kind) do nothing;
  end if;

  if email_event = 'order_received'::public.order_email_event then
    select email into branch_email
    from public.locations
    where id = new.location_id;

    if length(trim(coalesce(branch_email, ''))) > 3 then
      insert into public.order_email_outbox (
        order_id, event, recipient_kind, recipient_email, available_at
      ) values (
        new.id,
        email_event,
        'branch'::public.email_recipient_kind,
        lower(trim(branch_email)),
        now() + interval '10 seconds'
      ) on conflict (order_id, event, recipient_kind) do nothing;
    end if;
  end if;

  return new;
end;
$$;
