import { z } from "zod";
import { STATUSES } from "./enums";
import {
  categorySchema,
  colorSchema,
  fabricSchema,
  groupSchema,
  itemAttributesSchema,
  lengthSchema,
  occasionSchema,
  patternSchema,
  sleeveSchema,
  statusSchema,
} from "./schemas";

/** Request shapes for the items API (spec section 7). Shared by route handlers and client hooks. */

/** GET /api/items query. `status` may be a comma-separated list. */
export const listItemsQuerySchema = z.object({
  status: z
    .string()
    .optional()
    .transform((s) => (s ? s.split(",") : undefined))
    .pipe(z.array(z.enum(STATUSES)).optional()),
  group: groupSchema.optional(),
  category: categorySchema.optional(),
  color: colorSchema.optional(),
  occasion: occasionSchema.optional(),
});

/** POST /api/items: manual add. Items added by hand go straight into the wardrobe. */
export const createItemSchema = itemAttributesSchema;

/** PATCH /api/items/:id. `null` clears an optional attribute. */
export const itemPatchSchema = z
  .object({
    category: categorySchema,
    color: colorSchema,
    colorHex: itemAttributesSchema.shape.colorHex.unwrap().nullable(),
    accentHexes: itemAttributesSchema.shape.accentHexes.unwrap().nullable(),
    secondaryColor: colorSchema.nullable(),
    pattern: patternSchema,
    fabric: fabricSchema,
    sleeve: sleeveSchema.nullable(),
    length: lengthSchema.nullable(),
    occasions: itemAttributesSchema.shape.occasions,
    status: statusSchema,
    /** Replace the crop with the whole source photo (the crop was wrong). */
    useWholePhoto: z.literal(true),
  })
  .partial()
  .strict()
  .refine((p) => Object.keys(p).length > 0, { message: "Nothing to change" });
export type ItemPatchBody = z.infer<typeof itemPatchSchema>;

/** POST /api/items/confirm */
export const confirmItemsSchema = z.object({ ids: z.array(z.string()).min(1).max(200) });
