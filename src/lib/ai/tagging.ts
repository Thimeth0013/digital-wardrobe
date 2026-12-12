import { z } from "zod";
import { isUsableBox } from "@/lib/images/crop-math";
import {
  boxSchema,
  categorySchema,
  colorSchema,
  confidenceSchema,
  fabricSchema,
  itemAttributesSchema,
  lengthSchema,
  occasionSchema,
  patternSchema,
  sleeveSchema,
  type Box,
  type ItemAttributes,
} from "@/lib/wardrobe/schemas";
import type { Confidence } from "@/lib/wardrobe/enums";

/**
 * Pure parts of photo tagging (spec 5.1): the response schema Gemini must follow, and the
 * server-side clean-up of its answer. No SDK imports, so everything here is unit-tested.
 */

export const TAGGING_PROMPT = `You are a wardrobe cataloguer. The photo may show one or several garments, laid out flat, hanging, or worn by a person.
List every distinct garment you can see, once each. Ignore shoes, bags, jewellery, hats, people and background.
For each garment return a tight bounding box [ymin, xmin, ymax, xmax] on a 0-1000 scale, then tag it using only the allowed values.
If a garment is partly hidden, still list it and set confidence to low.
Fabric: give your best visual guess. Use unknown if you cannot tell.
Occasions: choose the 1-3 occasions this garment suits best.
Order items from top to bottom, then left to right.`;

/** What Gemini is asked to return. Enum values come from enums.ts via the zod schemas. */
export const taggingResponseSchema = z.object({
  items: z.array(
    z.object({
      box_2d: z.array(z.int().min(0).max(1000)).length(4),
      category: categorySchema,
      color: colorSchema,
      secondaryColor: colorSchema.optional(),
      pattern: patternSchema,
      fabric: fabricSchema,
      sleeve: sleeveSchema.optional(),
      length: lengthSchema.optional(),
      occasions: z.array(occasionSchema).min(1).max(3),
      confidence: confidenceSchema,
    }),
  ),
});

export type TaggedItem = {
  attributes: ItemAttributes;
  /** null means "use the whole photo" (the model's box was malformed). */
  box: Box | null;
  confidence: Confidence;
};

// Tags are validated strictly; the box separately, so a bad box doesn't lose a well-tagged garment.
const rawItemSchema = itemAttributesSchema.extend({
  occasions: z.array(occasionSchema).min(1).transform((list) => [...new Set(list)].slice(0, 3)),
  confidence: confidenceSchema,
  box_2d: z.unknown(),
});

function toBox(raw: unknown): Box | null {
  if (!Array.isArray(raw) || raw.length !== 4) return null;
  const [ymin, xmin, ymax, xmax] = raw;
  const parsed = boxSchema.safeParse({ ymin, xmin, ymax, xmax });
  return parsed.success ? parsed.data : null;
}

/** Rows: items whose centres are within this many units (of 1000) vertically count as one row. */
const ROW_TOLERANCE = 100;

/** Top to bottom, then left to right within a row. Items without a box go last. Never trust the model's order. */
export function sortByPosition<T extends { box: Box | null }>(items: T[]): T[] {
  const centre = (b: Box) => ({ y: (b.ymin + b.ymax) / 2, x: (b.xmin + b.xmax) / 2 });
  const boxed = items.filter((i) => i.box).sort((a, b) => centre(a.box!).y - centre(b.box!).y);

  const rows: T[][] = [];
  for (const item of boxed) {
    const row = rows.at(-1);
    if (row && centre(item.box!).y - centre(row[0].box!).y < ROW_TOLERANCE) row.push(item);
    else rows.push([item]);
  }
  const ordered = rows.flatMap((row) => row.sort((a, b) => centre(a.box!).x - centre(b.box!).x));
  return [...ordered, ...items.filter((i) => !i.box)];
}

/**
 * Turn Gemini's raw JSON into tagged items:
 * - items with invalid tags are dropped;
 * - a malformed box keeps the item with the whole photo (box = null);
 * - a well-formed box under 2% of the photo is treated as noise and dropped;
 * - result is re-sorted by position.
 */
export function cleanTaggingResponse(raw: unknown): TaggedItem[] {
  const list = z.object({ items: z.array(z.unknown()) }).safeParse(raw);
  if (!list.success) return [];

  const items: TaggedItem[] = [];
  for (const candidate of list.data.items) {
    const parsed = rawItemSchema.safeParse(candidate);
    if (!parsed.success) continue;
    const { box_2d, confidence, ...attributes } = parsed.data;
    const box = toBox(box_2d);
    if (box && !isUsableBox(box)) continue;
    items.push({ attributes, box, confidence });
  }
  return sortByPosition(items);
}
