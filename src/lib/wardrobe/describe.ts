import { LABELS, type Category, type Color, type Fabric, type Length, type Occasion, type Pattern, type Sleeve } from "./enums";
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

/** The colour in words: the picked shade's name ("Brick") when there is one, else the named colour. */
export function colorLabel(item: { color: Color; colorHex?: string }): string {
  return shadeOf(item.colorHex)?.label ?? LABELS.color[item.color];
}

export function itemName(item: {
  category: Category;
  color: Color;
  colorHex?: string;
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
