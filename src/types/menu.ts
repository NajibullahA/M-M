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
  acceptsOrders: boolean;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  openingHours: OpeningRange[];
};

export type MenuOption = {
  id: string;
  name: string;
  priceDeltaCents: number;
  isAvailable: boolean;
};

export type MenuOptionGroup = {
  id: string;
  name: string;
  minSelect: number;
  maxSelect: number;
  options: MenuOption[];
};

export type PublicMenuItem = {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  imageUrl: string | null;
  allergens: string[];
  additives: string[];
  isAvailable: boolean;
  optionGroups: MenuOptionGroup[];
};

export type PublicMenuCategory = {
  id: string;
  name: string;
  items: PublicMenuItem[];
};

export type LocationMenu = {
  location: PublicLocation;
  categories: PublicMenuCategory[];
};
