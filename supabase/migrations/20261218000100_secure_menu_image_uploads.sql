-- Browser uploads use the signed-in Supabase session. Object ownership is
-- derived from the location and item UUIDs embedded in the object path:
-- menu/{location_id}/{item_id}/{random_uuid}.webp

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'menu-images',
  'menu-images',
  true,
  2097152,
  array['image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function private.can_manage_menu_image_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    pg_catalog.array_length(storage.foldername(object_name), 1) = 3
    and (storage.foldername(object_name))[1] = 'menu'
    and storage.filename(object_name) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$'
    and exists (
      select 1
      from public.menu_items
      where menu_items.location_id::text = (storage.foldername(object_name))[2]
        and menu_items.id::text = (storage.foldername(object_name))[3]
        and private.has_location_access(menu_items.location_id)
    );
$$;

revoke all on function private.can_manage_menu_image_object(text) from public;
grant execute on function private.can_manage_menu_image_object(text)
  to authenticated, service_role;

drop policy if exists menu_images_public_read on storage.objects;
create policy menu_images_public_read
  on storage.objects for select
  to public
  using (bucket_id = 'menu-images');

drop policy if exists menu_images_staff_insert on storage.objects;
create policy menu_images_staff_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'menu-images'
    and private.can_manage_menu_image_object(name)
  );

drop policy if exists menu_images_staff_update on storage.objects;
create policy menu_images_staff_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'menu-images'
    and private.can_manage_menu_image_object(name)
  )
  with check (
    bucket_id = 'menu-images'
    and private.can_manage_menu_image_object(name)
  );

drop policy if exists menu_images_staff_delete on storage.objects;
create policy menu_images_staff_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'menu-images'
    and private.can_manage_menu_image_object(name)
  );
