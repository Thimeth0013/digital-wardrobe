import { COLOR_HEX, COLORS, type Color } from "./enums";
import { SHADES } from "./palette";

/**
 * Exact colours (from the colour wheel) and their link to the named colours that
 * outfit matching uses. Pure functions, unit-tested.
 */

export const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** sRGB -> CIELAB (D65), so "nearest" matches what people perceive. */
function toLab([r, g, b]: Rgb): Rgb {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/**
 * Extra reference shades per named colour (besides its swatch), so common shades land
 * where people expect: classic navy #000080 is "navy", not "purple".
 */
const ANCHORS: Record<Exclude<Color, "multi">, string[]> = {
  black: ["#000000", "#2b2b2b"],
  white: ["#ffffff", "#f8f8f6"],
  grey: ["#808080", "#b0b0b0", "#5a5a5a"],
  navy: ["#000080", "#1f305e", "#0b1d3a"],
  blue: ["#0000ff", "#4169e1", "#1e90ff"],
  lightblue: ["#add8e6", "#87ceeb"],
  green: ["#008000", "#228b22", "#2e8b57"],
  olive: ["#808000", "#556b2f"],
  beige: ["#f5f5dc", "#d2b48c", "#c8ad7f"],
  brown: ["#8b4513", "#654321", "#a0522d"],
  red: ["#ff0000", "#b22222", "#e34234", "#800000", "#800020", "#722f37", "#8b0000"], // incl. maroon, burgundy, wine
  pink: ["#ffc0cb", "#ff69b4", "#db7093"],
  yellow: ["#ffff00", "#ffd700", "#f0e68c"],
  orange: ["#ffa500", "#ff8c00", "#e2725b"],
  purple: ["#800080", "#9370db", "#4b0082"],
};

const NAMED = [
  ...COLORS.filter((c): c is Exclude<Color, "multi"> => c !== "multi").flatMap((c) =>
    [COLOR_HEX[c], ...ANCHORS[c]].map((hex) => [c, toLab(hexToRgb(hex))] as const),
  ),
  // Every palette shade maps exactly to its declared base colour.
  ...SHADES.map((s) => [s.base, toLab(hexToRgb(s.hex))] as const),
];

/** The named colour closest to an exact colour. Never returns "multi". */
export function nearestColor(hex: string): Color {
  const lab = toLab(hexToRgb(hex));
  let best: Color = "black";
  let bestDistance = Infinity;
  for (const [name, ref] of NAMED) {
    const d = (lab[0] - ref[0]) ** 2 + (lab[1] - ref[1]) ** 2 + (lab[2] - ref[2]) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      best = name;
    }
  }
  return best;
}

/** The colour to draw: the exact colour when there is one, otherwise the named colour's swatch. */
export function displayHex(item: { color: Color; colorHex?: string }): string {
  return item.colorHex ?? COLOR_HEX[item.color];
}

/** A soft tint of a colour for tile backgrounds (mixes `amount` of white in). */
export function tint(hex: string, amount = 0.82): string {
  const [r, g, b] = hexToRgb(hex);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${mix(r)} ${mix(g)} ${mix(b)})`;
}
