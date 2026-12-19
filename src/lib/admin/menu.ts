import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export async function getAdminMenu(locationId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("categories")
    .select(
      "id,name,image_url,sort_order,is_active,menu_items(id,item_number,name,price_cents,deposit_cents,is_available,image_url,sort_order)",
    )
    .eq("location_id", locationId)
    .order("sort_order")
    .order("sort_order", { referencedTable: "menu_items" });
  if (error) throw new Error("Speisekarte konnte nicht geladen werden.");
  return data;
}

export async function getAdminItem(locationId: string, itemId: string) {
  const admin = createAdminClient();
  const [{ data: item, error }, { data: categories }] = await Promise.all([
    admin
      .from("menu_items")
      .select("*,option_groups(*,options:options!options_group_id_fkey(*))")
      .eq("location_id", locationId)
      .eq("id", itemId)
      .maybeSingle(),
    admin
      .from("categories")
      .select("id,name")
      .eq("location_id", locationId)
      .order("sort_order"),
  ]);
  if (error || !item) return null;
  return {
    item: {
      ...item,
      option_groups: item.option_groups
        .map((group) => ({
          ...group,
          options: [...group.options].sort(
            (left, right) => left.sort_order - right.sort_order,
          ),
        }))
        .sort((left, right) => left.sort_order - right.sort_order),
    },
    categories: categories ?? [],
  };
}

export async function getAdminItemById(itemId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("menu_items")
    .select("location_id")
    .eq("id", itemId)
    .maybeSingle();
  return data ? getAdminItem(data.location_id, itemId) : null;
}

export async function getLocationItemChoices(locationId: string) {
  const { data, error } = await createAdminClient()
    .from("menu_items")
    .select("id,name,item_number")
    .eq("location_id", locationId)
    .order("name");
  return error ? [] : data;
}

export async function getAdminCategories(locationId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("categories")
    .select("id,name")
    .eq("location_id", locationId)
    .order("sort_order");
  if (error) throw new Error("Kategorien konnten nicht geladen werden.");
  return data;
}

export async function getOwnerCopyDestinations() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("locations")
    .select("id,name,categories(id,name)")
    .is("archived_at", null)
    .order("name");
  if (error) return [];
  return data.map((location) => ({
    id: location.id,
    name: location.name,
    categories: location.categories,
  }));
}
