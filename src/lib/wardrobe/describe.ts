import { LABELS, type Category, type Color, type Fabric, type Length, type Occasion, type Pattern, type Sleeve } from "./enums";
import { nearestColor } from "./colors";
import { shadeOf } from "./palette";

/** Plain-word item names built from the tags, e.g. "Striped navy linen shirt". */

const PATTERN_WORD: Partial<Record<Pattern, string>> = {
  striped: "striped",
  checked: "checked",
  floral: "floral",
  graphic: "printed",
};

// Fabrics that don't help someone picture the garment are left out of the name.
const SILENT_FABRICS: Fabric[] = ["unknown", "blend"];

/** One exact colour in words: the shade's name ("Brick") when it is one of ours, else `fallback`. */
function hexLabel(hex: string | undefined, fallback: Color): string {
  return shadeOf(hex)?.label ?? LABELS.color[fallback];
}

/** The colours in words: "Brick", or for mixed pieces "Navy & white" / "Navy, white & red". */
export function colorLabel(item: { color: Color; colorHex?: string; accentHexes?: string[] }): string {
  const words = [
    hexLabel(item.colorHex, item.color),
    ...(item.accentHexes ?? []).map((h) => hexLabel(h, nearestColor(h)).toLowerCase()),
  ];
  return words.length === 1 ? words[0] : `${words.slice(0, -1).join(", ")} & ${words.at(-1)}`;
}

export function itemName(item: {
  category: Category;
  color: Color;
  colorHex?: string;
  accentHexes?: string[];
  pattern: Pattern;
  fabric: Fabric;
}): string {
  const words = [
    PATTERN_WORD[item.pattern],
    item.color === "multi" && !item.colorHex ? "multicoloured" : colorLabel(item).toLowerCase(),
    SILENT_FABRICS.includes(item.fabric) ? undefined : LABELS.fabric[item.fabric].toLowerCase(),
    LABELS.category[item.category].toLowerCase(),
  ].filter(Boolean);
  const name = words.join(" ");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Second line under a name: cut and what it's good for, e.g. "Short sleeves, for casual and work". */
export function itemDetail(item: { sleeve?: Sleeve; length?: Length; occasions: Occasion[] }): string {
  const cut = item.sleeve ? LABELS.sleeve[item.sleeve] : item.length ? LABELS.length[item.length] : undefined;
  const occasions = item.occasions.map((o) => LABELS.occasion[o].toLowerCase());
  const forText = occasions.length > 1 ? `${occasions.slice(0, -1).join(", ")} and ${occasions.at(-1)}` : occasions[0];
  const parts = [cut, forText && `for ${forText}`].filter(Boolean) as string[];
  const text = parts.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
