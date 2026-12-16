create type public.order_email_event as enum (
  'order_received',
  'ready',
  'out_for_delivery',
  'cancelled'
);
create type public.email_recipient_kind as enum ('customer', 'branch');
create type public.email_delivery_status as enum (
  'pending',
  'processing',
  'sent',
  'failed'
);

create table public.order_email_outbox (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  event public.order_email_event not null,
  recipient_kind public.email_recipient_kind not null,
  recipient_email text not null check (length(trim(recipient_email)) > 3),
  status public.email_delivery_status not null default 'pending',
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  sent_at timestamptz,
  resend_email_id text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (order_id, event, recipient_kind)
);

create index order_email_outbox_pending_idx
  on public.order_email_outbox (available_at, created_at)
  where status in ('pending', 'failed', 'processing');

comment on table public.order_email_outbox is
  'Transactional email outbox. Unique event rows and Resend idempotency keys prevent duplicate delivery.';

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
    email_event := case new.status
      when 'ready'::public.order_status then 'ready'::public.order_email_event
      when 'out_for_delivery'::public.order_status then 'out_for_delivery'::public.order_email_event
      when 'cancelled'::public.order_status then 'cancelled'::public.order_email_event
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

create trigger enqueue_order_emails
  after insert or update of status on public.orders
  for each row execute function private.enqueue_order_emails();

alter table public.order_email_outbox enable row level security;

create or replace function public.claim_order_email_outbox(
  p_limit integer default 20,
  p_order_id uuid default null
)
returns setof public.order_email_outbox
language sql
security definer
set search_path = ''
as $$
  with candidates as (
    select id
    from public.order_email_outbox
    where attempts < 10
      and (p_order_id is null or order_id = p_order_id)
      and (
        (
          status in ('pending', 'failed')
          and (p_order_id is not null or available_at <= now())
        )
        or (status = 'processing' and locked_at < now() - interval '10 minutes')
      )
    order by available_at, created_at
    for update skip locked
    limit greatest(1, least(p_limit, 100))
  )
  update public.order_email_outbox as outbox
  set status = 'processing',
      attempts = outbox.attempts + 1,
      locked_at = now(),
      updated_at = now(),
      last_error = null
  from candidates
  where outbox.id = candidates.id
  returning outbox.*;
$$;

revoke all on table public.order_email_outbox from public, anon, authenticated;
revoke all on function public.claim_order_email_outbox(integer, uuid)
  from public, anon, authenticated;
grant execute on function public.claim_order_email_outbox(integer, uuid)
  to service_role;
