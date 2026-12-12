import { z } from "zod";
import { HEX_PATTERN } from "./colors";
import {
  CATEGORIES,
  COLORS,
  CONFIDENCES,
  FABRICS,
  GROUPS,
  LENGTHS,
  OCCASIONS,
  PATTERNS,
  SLEEVES,
  STATUSES,
} from "./enums";

export const groupSchema = z.enum(GROUPS);
export const categorySchema = z.enum(CATEGORIES);
export const colorSchema = z.enum(COLORS);
export const patternSchema = z.enum(PATTERNS);
export const fabricSchema = z.enum(FABRICS);
export const sleeveSchema = z.enum(SLEEVES);
export const lengthSchema = z.enum(LENGTHS);
export const occasionSchema = z.enum(OCCASIONS);
export const statusSchema = z.enum(STATUSES);
export const confidenceSchema = z.enum(CONFIDENCES);

const coord = z.number().min(0).max(1000);

/** Box in the source photo, 0-1000 scale (Gemini's convention). Named keys, so axis order can't be mixed up. */
export const boxSchema = z
  .object({ ymin: coord, xmin: coord, ymax: coord, xmax: coord })
  .refine((b) => b.ymin < b.ymax && b.xmin < b.xmax, { message: "Box must have positive size" });
export type Box = z.infer<typeof boxSchema>;

/** What a person (chips) or the AI (tagging) chooses. Everything else on an item is derived. */
export const itemAttributesSchema = z.object({
  category: categorySchema,
  color: colorSchema,
  /** Exact colour from the colour wheel. When set, `color` is derived from it (nearest named colour). */
  colorHex: z.string().regex(HEX_PATTERN).optional(),
  /** Further exact colours for a mixed-colour piece (main colour is `colorHex`). Sets `secondaryColor`. */
  accentHexes: z.array(z.string().regex(HEX_PATTERN)).min(1).max(3).optional(),
  secondaryColor: colorSchema.optional(),
  pattern: patternSchema,
  fabric: fabricSchema,
  sleeve: sleeveSchema.optional(),
  length: lengthSchema.optional(),
  occasions: z
    .array(occasionSchema)
    .min(1)
    .refine((list) => new Set(list).size === list.length, { message: "Occasions must be unique" }),
});
export type ItemAttributes = z.infer<typeof itemAttributesSchema>;

/** Fields `finalizeItem` computes. Never set them anywhere else. */
export const derivedFieldsSchema = z.object({
  group: groupSchema,
  warmth: z.number().int().min(1).max(5),
  breathability: z.number().int().min(1).max(5),
  compactLine: z.string(),
});
export type DerivedFields = z.infer<typeof derivedFieldsSchema>;

export const aiInfoSchema = z.object({
  model: z.string(),
  confidence: confidenceSchema,
  edited: z.boolean(),
});

/** A wardrobe item as the app sees it (the DB document with `_id` mapped to `id`). */
export const wardrobeItemSchema = itemAttributesSchema.extend({
  ...derivedFieldsSchema.shape,
  id: z.string(),
  userId: z.string(),
  ownerId: z.string(),
  status: statusSchema,
  // Absent for items added manually without a photo.
  imageUrl: z.url().optional(),
  thumbUrl: z.url().optional(),
  sourcePhotoUrl: z.url().optional(),
  sourceBox: boxSchema.optional(),
  // Absent for items added manually.
  ai: aiInfoSchema.optional(),
  lastWornAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type WardrobeItem = z.infer<typeof wardrobeItemSchema>;
