/**
 * Single source of truth for every wardrobe value list (spec section 4).
 * zod schemas, the Gemini response schema and the UI chips all derive from here.
 * Ask the human before changing any list.
 */

export const GROUPS = ["top", "bottom", "outer", "onepiece", "other"] as const;
export type Group = (typeof GROUPS)[number];

export const CATEGORIES_BY_GROUP = {
  top: ["tshirt", "shirt", "polo", "blouse", "tank", "sweater", "hoodie"],
  bottom: ["shorts", "jeans", "chinos", "trousers", "joggers", "skirt", "leggings"],
  outer: ["jacket", "blazer", "cardigan"],
  onepiece: ["dress", "jumpsuit"],
  other: ["sarong", "kurta", "saree", "traditional", "other"],
} as const satisfies Record<Group, readonly string[]>;

export type Category = (typeof CATEGORIES_BY_GROUP)[Group][number];
export const CATEGORIES = GROUPS.flatMap((g) => CATEGORIES_BY_GROUP[g]) as unknown as readonly [
  Category,
  ...Category[],
];

const GROUP_BY_CATEGORY = Object.fromEntries(
  GROUPS.flatMap((g) => CATEGORIES_BY_GROUP[g].map((c) => [c, g])),
) as Record<Category, Group>;

export function groupOf(category: Category): Group {
  return GROUP_BY_CATEGORY[category];
}

export const COLORS = [
  "black",
  "white",
  "grey",
  "navy",
  "blue",
  "lightblue",
  "green",
  "olive",
  "beige",
  "brown",
  "red",
  "pink",
  "yellow",
  "orange",
  "purple",
  "multi",
] as const;
export type Color = (typeof COLORS)[number];

/** Swatch colours. `multi` is drawn as a multi-colour swatch in the UI; its hex is a fallback. */
export const COLOR_HEX: Record<Color, string> = {
  black: "#1a1a1a",
  white: "#ffffff",
  grey: "#9ca3af",
  navy: "#1e2a4a",
  blue: "#2563eb",
  lightblue: "#93c5fd",
  green: "#16a34a",
  olive: "#6b7239",
  beige: "#e8dcc4",
  brown: "#7c4a2d",
  red: "#dc2626",
  pink: "#f9a8d4",
  yellow: "#facc15",
  orange: "#f97316",
  purple: "#7e22ce",
  multi: "#a3a3a3",
};

export const NEUTRAL_COLORS: readonly Color[] = ["black", "white", "grey", "navy", "beige", "brown", "lightblue"];
export type ColorTone = "neutral" | "accent";
export function colorTone(color: Color): ColorTone {
  return NEUTRAL_COLORS.includes(color) ? "neutral" : "accent";
}

export const PATTERNS = ["plain", "striped", "checked", "floral", "graphic", "textured", "other"] as const;
export type Pattern = (typeof PATTERNS)[number];

export const FABRICS = [
  "cotton",
  "linen",
  "polyester",
  "rayon",
  "denim",
  "wool",
  "knit",
  "fleece",
  "silk",
  "nylon",
  "leather",
  "blend",
  "unknown",
] as const;
export type Fabric = (typeof FABRICS)[number];

export const SLEEVES = ["sleeveless", "short", "threequarter", "long"] as const;
export type Sleeve = (typeof SLEEVES)[number];
export const SLEEVE_GROUPS: readonly Group[] = ["top", "outer", "onepiece"];

export const LENGTHS = ["short", "knee", "full"] as const;
export type Length = (typeof LENGTHS)[number];
export const LENGTH_GROUPS: readonly Group[] = ["bottom", "onepiece"];

export const OCCASIONS = ["casual", "work", "formal", "party", "sport", "festive"] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const STATUSES = ["draft", "active", "laundry", "archived"] as const;
export type Status = (typeof STATUSES)[number];

export const CONFIDENCES = ["low", "medium", "high"] as const;
export type Confidence = (typeof CONFIDENCES)[number];

/** Plain-word labels for chips. Every value in every list above has one. */
export const LABELS = {
  group: { top: "Tops", bottom: "Bottoms", outer: "Outer", onepiece: "Dresses", other: "Other" },
  category: {
    tshirt: "T-shirt",
    shirt: "Shirt",
    polo: "Polo",
    blouse: "Blouse",
    tank: "Tank top",
    sweater: "Sweater",
    hoodie: "Hoodie",
    shorts: "Shorts",
    jeans: "Jeans",
    chinos: "Chinos",
    trousers: "Trousers",
    joggers: "Joggers",
    skirt: "Skirt",
    leggings: "Leggings",
    jacket: "Jacket",
    blazer: "Blazer",
    cardigan: "Cardigan",
    dress: "Dress",
    jumpsuit: "Jumpsuit",
    sarong: "Sarong",
    kurta: "Kurta",
    saree: "Saree",
    traditional: "Traditional",
    other: "Other",
  },
  color: {
    black: "Black",
    white: "White",
    grey: "Grey",
    navy: "Navy",
    blue: "Blue",
    lightblue: "Light blue",
    green: "Green",
    olive: "Olive",
    beige: "Beige",
    brown: "Brown",
    red: "Red",
    pink: "Pink",
    yellow: "Yellow",
    orange: "Orange",
    purple: "Purple",
    multi: "Many colours",
  },
  pattern: {
    plain: "Plain",
    striped: "Striped",
    checked: "Checked",
    floral: "Floral",
    graphic: "Print",
    textured: "Textured",
    other: "Other",
  },
  fabric: {
    cotton: "Cotton",
    linen: "Linen",
    polyester: "Polyester",
    rayon: "Rayon",
    denim: "Denim",
    wool: "Wool",
    knit: "Knit",
    fleece: "Fleece",
    silk: "Silk",
    nylon: "Nylon",
    leather: "Leather",
    blend: "Mixed",
    unknown: "Not sure",
  },
  sleeve: { sleeveless: "No sleeves", short: "Short sleeves", threequarter: "3/4 sleeves", long: "Long sleeves" },
  length: { short: "Short", knee: "Knee length", full: "Full length" },
  occasion: {
    casual: "Casual",
    work: "Work",
    formal: "Formal",
    party: "Party",
    sport: "Sport",
    festive: "Festive",
  },
  status: { draft: "To review", active: "In wardrobe", laundry: "In the wash", archived: "Removed" },
} as const satisfies {
  group: Record<Group, string>;
  category: Record<Category, string>;
  color: Record<Color, string>;
  pattern: Record<Pattern, string>;
  fabric: Record<Fabric, string>;
  sleeve: Record<Sleeve, string>;
  length: Record<Length, string>;
  occasion: Record<Occasion, string>;
  status: Record<Status, string>;
};
