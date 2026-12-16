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

  update public.order_email_outbox
  set recipient_email = 'deleted@invalid.local',
      last_error = null,
      updated_at = now()
  where recipient_kind = 'customer'::public.email_recipient_kind
    and order_id in (
      select id from public.orders where user_id = p_user_id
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

revoke all on function public.delete_account_data(uuid, text)
  from public, anon, authenticated;
grant execute on function public.delete_account_data(uuid, text)
  to service_role;
