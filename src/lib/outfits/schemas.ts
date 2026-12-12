import { z } from "zod";
import { occasionSchema } from "@/lib/wardrobe/schemas";
import { BANDS } from "./types";

export const MAX_DAYS = 7;
export const MAX_PER_DAY = 3;

export const weatherSchema = z.object({ band: z.enum(BANDS), rainy: z.boolean(), humid: z.boolean() });

export const daySettingsSchema = z.object({
  weather: weatherSchema,
  occasion: occasionSchema,
  count: z.int().min(1).max(MAX_PER_DAY),
});

/** POST /api/plans */
export const MAX_WISHES = 200;

export const createPlanSchema = z.object({
  place: z.string().trim().max(80).optional(),
  /** Free-text ideas for the AI, e.g. "long sleeves in the morning". */
  wishes: z.string().trim().max(MAX_WISHES).optional(),
  days: z.array(daySettingsSchema).min(1).max(MAX_DAYS),
});
export type CreatePlanBody = z.infer<typeof createPlanSchema>;

/** POST /api/plans/:id/swap and /worn */
export const outfitRefSchema = z.object({ day: z.int().min(0).max(MAX_DAYS - 1), key: z.string().min(1) });
