alter table public.categories
  add column if not exists image_url text;

-- Item paths remain menu/{location_id}/{item_id}/{object_id}.webp.
-- Category paths are menu/{location_id}/categories/{category_id}/{object_id}.webp.
create or replace function private.can_manage_menu_image_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    storage.filename(object_name) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$'
    and (
      (
        pg_catalog.array_length(storage.foldername(object_name), 1) = 3
        and (storage.foldername(object_name))[1] = 'menu'
        and exists (
          select 1
          from public.menu_items
          where menu_items.location_id::text = (storage.foldername(object_name))[2]
            and menu_items.id::text = (storage.foldername(object_name))[3]
            and private.has_location_access(menu_items.location_id)
        )
      )
      or
      (
        pg_catalog.array_length(storage.foldername(object_name), 1) = 4
        and (storage.foldername(object_name))[1] = 'menu'
        and (storage.foldername(object_name))[3] = 'categories'
        and exists (
          select 1
          from public.categories
          where categories.location_id::text = (storage.foldername(object_name))[2]
            and categories.id::text = (storage.foldername(object_name))[4]
            and private.has_location_access(categories.location_id)
        )
      )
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
