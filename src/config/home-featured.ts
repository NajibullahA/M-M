export type PromoPoster = {
  imageUrl: string;
  alt: string;
  href: string;
};

export const homeFeaturedConfig: {
  itemNumbers: readonly string[];
  showPromoPoster: boolean;
  promoPoster: PromoPoster | null;
} = {
  // TODO: owner to confirm bestsellers.
  itemNumbers: ["1", "2", "3", "4"],
  showPromoPoster: true,
  promoPoster: null,
};
