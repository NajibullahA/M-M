create or replace function public.count_linkable_guest_orders(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  confirmed_email text;
  result integer;
begin
  select email into confirmed_email
  from auth.users
  where id = p_user_id and email_confirmed_at is not null;

  if confirmed_email is null then
    return 0;
  end if;

  select count(*)::integer into result
  from public.orders
  where user_id is null
    and guest_email is not null
    and lower(guest_email) = lower(confirmed_email)
    and anonymized_at is null;
  return result;
end;
$$;

create or replace function public.link_confirmed_guest_orders(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  confirmed_email text;
  linked integer;
begin
  select email into confirmed_email
  from auth.users
  where id = p_user_id and email_confirmed_at is not null;

  if confirmed_email is null then
    raise exception 'A confirmed email address is required.' using errcode = '42501';
  end if;

  update public.orders
  set user_id = p_user_id,
      guest_token = null
  where user_id is null
    and guest_email is not null
    and lower(guest_email) = lower(confirmed_email)
    and anonymized_at is null;
  get diagnostics linked = row_count;
  return linked;
end;
$$;

revoke all on function public.count_linkable_guest_orders(uuid) from public, anon, authenticated;
revoke all on function public.link_confirmed_guest_orders(uuid) from public, anon, authenticated;
grant execute on function public.count_linkable_guest_orders(uuid) to service_role;
grant execute on function public.link_confirmed_guest_orders(uuid) to service_role;
