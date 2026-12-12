import { LABELS, type Category, type Color, type Fabric, type Pattern } from "./enums";

/** Plain-word item names built from the tags, e.g. "Striped navy linen shirt". */

const PATTERN_WORD: Partial<Record<Pattern, string>> = {
  striped: "striped",
  checked: "checked",
  floral: "floral",
  graphic: "printed",
};

// Fabrics that don't help someone picture the garment are left out of the name.
const SILENT_FABRICS: Fabric[] = ["unknown", "blend"];

export function itemName(item: { category: Category; color: Color; pattern: Pattern; fabric: Fabric }): string {
  const words = [
    PATTERN_WORD[item.pattern],
    item.color === "multi" ? "multicoloured" : LABELS.color[item.color].toLowerCase(),
    SILENT_FABRICS.includes(item.fabric) ? undefined : LABELS.fabric[item.fabric].toLowerCase(),
    LABELS.category[item.category].toLowerCase(),
  ].filter(Boolean);
  const name = words.join(" ");
  return name.charAt(0).toUpperCase() + name.slice(1);
}
