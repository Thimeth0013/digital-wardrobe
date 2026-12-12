import type { Color } from "./enums";

/**
 * The shades people pick from when choosing a colour by hand, in small families.
 * A pick stores the exact `hex` as the item's `colorHex`; `base` is the named colour
 * outfit matching uses (finalizeItem derives it from the hex, see colors.ts).
 * Keep each family short: this is meant to be quick to scan.
 */
export type Shade = { id: string; label: string; hex: string; base: Exclude<Color, "multi"> };
export type ShadeFamily = { id: string; label: string; shades: Shade[] };

export const PALETTE: ShadeFamily[] = [
  {
    id: "mono",
    label: "Black, white & grey",
    shades: [
      { id: "black", label: "Black", hex: "#1a1a1a", base: "black" },
      { id: "charcoal", label: "Charcoal", hex: "#3c4148", base: "grey" },
      { id: "grey", label: "Grey", hex: "#9ca3af", base: "grey" },
      { id: "silver", label: "Silver", hex: "#c9ccd1", base: "grey" },
      { id: "ivory", label: "Ivory", hex: "#f6f1e4", base: "white" },
      { id: "white", label: "White", hex: "#ffffff", base: "white" },
    ],
  },
  {
    id: "earthy",
    label: "Earthy",
    shades: [
      { id: "beige", label: "Beige", hex: "#e3d5b8", base: "beige" },
      { id: "camel", label: "Camel", hex: "#c19a6b", base: "beige" },
      { id: "khaki", label: "Khaki", hex: "#b5a77a", base: "beige" },
      { id: "olive", label: "Olive", hex: "#6b7239", base: "olive" },
      { id: "brick", label: "Brick", hex: "#a5432f", base: "red" },
      { id: "brown", label: "Brown", hex: "#7c4a2d", base: "brown" },
    ],
  },
  {
    id: "pastel",
    label: "Pastel",
    shades: [
      { id: "blush", label: "Blush", hex: "#f3c4c8", base: "pink" },
      { id: "peach", label: "Peach", hex: "#f7c9a6", base: "orange" },
      { id: "butter", label: "Butter", hex: "#f5e6a3", base: "yellow" },
      { id: "mint", label: "Mint", hex: "#bfe3cc", base: "green" },
      { id: "sky", label: "Sky blue", hex: "#b9d8f0", base: "lightblue" },
      { id: "lavender", label: "Lavender", hex: "#cdbde6", base: "purple" },
    ],
  },
  {
    id: "bright",
    label: "Bright",
    shades: [
      { id: "red", label: "Red", hex: "#d62828", base: "red" },
      { id: "orange", label: "Orange", hex: "#f07a1a", base: "orange" },
      { id: "yellow", label: "Yellow", hex: "#f4c430", base: "yellow" },
      { id: "green", label: "Green", hex: "#1f9d55", base: "green" },
      { id: "turquoise", label: "Turquoise", hex: "#1fb5ad", base: "blue" },
      { id: "royal", label: "Royal blue", hex: "#2852d6", base: "blue" },
      { id: "fuchsia", label: "Fuchsia", hex: "#d0307c", base: "pink" },
    ],
  },
  {
    id: "dark",
    label: "Dark",
    shades: [
      { id: "navy", label: "Navy", hex: "#1e2a4a", base: "navy" },
      { id: "maroon", label: "Maroon", hex: "#6b1f2a", base: "red" },
      { id: "forest", label: "Forest green", hex: "#1f4a35", base: "green" },
      { id: "teal", label: "Teal", hex: "#0f5a5e", base: "blue" },
      { id: "plum", label: "Plum", hex: "#5a2a52", base: "purple" },
      { id: "chocolate", label: "Chocolate", hex: "#4a2c20", base: "brown" },
    ],
  },
];

export const SHADES: Shade[] = PALETTE.flatMap((f) => f.shades);

/** The shade an exact hex came from, if it is one of ours. */
export function shadeOf(hex: string | undefined): Shade | undefined {
  if (!hex) return undefined;
  const h = hex.toLowerCase();
  return SHADES.find((s) => s.hex === h);
}
