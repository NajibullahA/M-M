alter table public.orders
  add column if not exists idempotency_key text;

create unique index if not exists orders_idempotency_key_unique
  on public.orders (idempotency_key)
  where idempotency_key is not null;

alter table public.order_items
  add column if not exists item_number_snapshot text,
  add column if not exists note text;

comment on column public.orders.idempotency_key is
  'Client-generated UUID used to make order submission idempotent.';
comment on column public.order_items.item_number_snapshot is
  'Printed menu number captured for confirmations and kitchen tickets.';
comment on column public.order_items.note is
  'Customer note captured for this cart line.';

-- RLS still limits authenticated customers to their own orders and items.
grant select on public.orders, public.order_items to authenticated;
