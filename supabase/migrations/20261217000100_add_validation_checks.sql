-- Defense in depth for the same limits enforced by the shared Zod schemas.
-- NOT VALID keeps legacy rows deployable while every new or changed row is checked.

alter table public.locations
  add constraint locations_postal_code_de check (postal_code ~ '^[0-9]{5}$') not valid,
  add constraint locations_phone_e164 check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$') not valid,
  add constraint locations_address_lengths check (
    length(trim(address_line1)) between 3 and 120
    and length(trim(city)) between 2 and 80
  ) not valid,
  add constraint locations_cents_sensible check (
    min_order_cents between 0 and 100000000
    and delivery_fee_cents between 0 and 100000000
  ) not valid;

alter table public.delivery_zones
  add constraint delivery_zones_postal_code_de check (postal_code ~ '^[0-9]{5}$') not valid,
  add constraint delivery_zones_cents_sensible check (
    (min_order_cents is null or min_order_cents between 0 and 100000000)
    and fee_cents between 0 and 100000000
  ) not valid;

alter table public.profiles
  add constraint profiles_phone_e164 check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$') not valid,
  add constraint profiles_name_length check (full_name is null or length(trim(full_name)) between 2 and 80) not valid;

alter table public.menu_items
  add constraint menu_items_description_length check (description is null or length(description) <= 500) not valid,
  add constraint menu_items_cents_sensible check (
    price_cents between 0 and 100000000 and deposit_cents between 0 and 100000000
  ) not valid;

alter table public.options
  add constraint options_cents_sensible check (
    price_delta_cents between -100000000 and 100000000
    and deposit_cents between 0 and 100000000
  ) not valid;

alter table public.option_groups
  add constraint option_groups_selection_sensible check (
    min_select between 0 and 99 and max_select between 1 and 99
  ) not valid;

alter table public.orders
  add constraint orders_phone_e164 check (guest_phone is null or guest_phone ~ '^\+[1-9][0-9]{6,14}$') not valid,
  add constraint orders_postal_code_de check (delivery_postal_code is null or delivery_postal_code ~ '^[0-9]{5}$') not valid,
  add constraint orders_notes_length check (notes is null or length(notes) <= 300) not valid,
  add constraint orders_cents_sensible check (
    subtotal_cents between 0 and 100000000
    and deposit_cents between 0 and 100000000
    and delivery_fee_cents between 0 and 100000000
    and total_cents between 0 and 100000000
  ) not valid;

alter table public.order_items
  add constraint order_items_quantity_range check (quantity between 1 and 99) not valid,
  add constraint order_items_note_length check (note is null or length(note) <= 300) not valid,
  add constraint order_items_cents_sensible check (
    unit_price_cents_snapshot between 0 and 100000000
    and unit_deposit_cents_snapshot between 0 and 100000000
    and line_total_cents between 0 and 100000000
    and line_deposit_cents between 0 and 100000000
  ) not valid;

alter table public.saved_delivery_addresses
  add constraint saved_addresses_postal_code_de check (postal_code ~ '^[0-9]{5}$') not valid,
  add constraint saved_addresses_lengths check (
    length(trim(full_name)) between 2 and 80
    and length(trim(address_line1)) between 3 and 120
    and length(trim(city)) between 2 and 80
  ) not valid;
