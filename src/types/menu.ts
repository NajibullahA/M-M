export type OpeningRange = {
  id: string;
  weekday: number;
  open_time: string;
  close_time: string;
};

export type PublicLocation = {
  id: string;
  slug: string;
  name: string;
  addressLine1: string;
  addressLine2: string | null;
  postalCode: string;
  city: string;
  phone: string | null;
  halal: boolean;
  acceptsOrders: boolean;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  deliveryFeeCents: number;
  minOrderCents: number;
  openingHours: OpeningRange[];
};

export type MenuOption = {
  id: string;
  name: string;
  priceDeltaCents: number;
  depositCents: number;
  isAvailable: boolean;
  isDefault: boolean;
};

export type MenuOptionGroup = {
  id: string;
  name: string;
  minSelect: number;
  maxSelect: number;
  requiredIfOptionId: string | null;
  options: MenuOption[];
};

export type PublicMenuItem = {
  id: string;
  itemNumber: string | null;
  name: string;
  description: string | null;
  priceCents: number;
  depositCents: number;
  imageUrl: string | null;
  allergens: string[] | null;
  additives: string[];
  isAvailable: boolean;
  optionGroups: MenuOptionGroup[];
};

export type PublicMenuCategory = {
  id: string;
  name: string;
  imageUrl: string | null;
  items: PublicMenuItem[];
};

export type LocationMenu = {
  location: PublicLocation;
  categories: PublicMenuCategory[];
};
