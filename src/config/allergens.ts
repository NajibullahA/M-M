export const ALLERGEN_LEGEND = {
  A: "Eier",
  B: "Erdnüsse",
  C: "Glutenhaltiges Getreide",
  D: "Lupine",
  E: "Milch",
  F: "Schwefeldioxid",
  G: "Sellerie",
  H: "Senf",
  I: "Sojabohnen",
} as const;

export type AllergenCode = keyof typeof ALLERGEN_LEGEND;
