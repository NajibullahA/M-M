-- RLS policies decide which rows authenticated users may access. These table
-- privileges are still required before PostgreSQL evaluates those policies.
grant usage on schema public to authenticated, service_role;

grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.location_staff to authenticated;

grant select, insert, update, delete on table
  public.locations,
  public.location_opening_hours,
  public.delivery_zones,
  public.categories,
  public.menu_items,
  public.option_groups,
  public.options,
  public.orders,
  public.order_items,
  public.order_status_history,
  public.payments
to authenticated;

-- Server-only pricing and guest order routes use the service role. It bypasses
-- RLS, but PostgreSQL table privileges must still be granted explicitly.
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

alter default privileges in schema public
  grant all privileges on tables to service_role;
alter default privileges in schema public
  grant all privileges on sequences to service_role;
