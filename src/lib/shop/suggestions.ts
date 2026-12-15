import { z } from "zod";
import { MAX_WISHES } from "@/lib/outfits/schemas";
import { groupOf, LENGTH_GROUPS, SLEEVE_GROUPS, type Category, type Color, type Occasion } from "@/lib/wardrobe/enums";
import {
  categorySchema,
  colorSchema,
  fabricSchema,
  lengthSchema,
  occasionSchema,
  patternSchema,
  sleeveSchema,
} from "@/lib/wardrobe/schemas";

/**
 * Shopping ideas (owner decision): the person picks pieces they own and the AI suggests what to
 * buy to style with them. Pure parts live here: request/response shapes, the compact AI input,
 * and the clean-up that drops anything they already own. Unit-tested without the AI.
 */

export const MAX_PICKED = 6;
export const MAX_SUGGESTIONS = 5;

/** POST /api/shop */
export const createShopSchema = z.object({
  itemIds: z.array(z.string()).min(1).max(MAX_PICKED),
  occasion: occasionSchema.optional(),
  wishes: z.string().trim().max(MAX_WISHES).optional(),
});
export type CreateShopBody = z.infer<typeof createShopSchema>;

/** What Gemini must return. Values come from enums.ts via the zod schemas. */
export const shopResponseSchema = z.object({
  suggestions: z.array(
    z.object({
      category: categorySchema,
      color: colorSchema,
      pattern: patternSchema,
      fabric: fabricSchema,
      sleeve: sleeveSchema.optional(),
      length: lengthSchema.optional(),
      /** Numbers of the picked pieces (1-based) this goes with. */
      pairsWith: z.array(z.int().min(1)).min(1),
      reason: z.string(),
    }),
  ),
});

export type Suggestion = {
  category: Category;
  color: Color;
  pattern: z.infer<typeof patternSchema>;
  fabric: z.infer<typeof fabricSchema>;
  sleeve?: z.infer<typeof sleeveSchema>;
  length?: z.infer<typeof lengthSchema>;
  /** Ids of the picked pieces it goes with. */
  pairsWith: string[];
  reason: string;
};

type Piece = { id: string; category: Category; color: Color; compactLine: string };

export function compactShop(opts: {
  picked: Piece[];
  wardrobe: Piece[];
  occasion?: Occasion;
  wishes?: string;
}): string {
  const lines: string[] = [];
  if (opts.occasion) lines.push(`Occasion: ${opts.occasion}`);
  if (opts.wishes) lines.push(`Their ideas: ${opts.wishes.replace(/\s+/g, " ")}`);
  lines.push("Picked pieces:");
  opts.picked.forEach((p, i) => lines.push(`#${i + 1} ${p.compactLine}`));
  // Distinct lines only: the AI needs to know what exists, not how many.
  const owned = [...new Set(opts.wardrobe.map((p) => p.compactLine))];
  lines.push("They already own (do not suggest these):");
  for (const l of owned) lines.push(`- ${l}`);
  return lines.join("\n");
}

const sameKind = (a: { category: Category; color: Color }, b: { category: Category; color: Color }) =>
  a.category === b.category && a.color === b.color;

/**
 * Turn the AI's answer into suggestions: invalid entries dropped, anything matching a piece they
 * own (same type and colour) dropped, duplicates dropped, sleeve/length kept only where they apply,
 * picked-piece numbers mapped to ids, short reasons, at most MAX_SUGGESTIONS.
 */
export function cleanSuggestions(raw: unknown, picked: Piece[], wardrobe: Piece[]): Suggestion[] {
  const list = z.object({ suggestions: z.array(z.unknown()) }).safeParse(raw);
  if (!list.success) return [];
  const item = shopResponseSchema.shape.suggestions.element;

  const out: Suggestion[] = [];
  for (const candidate of list.data.suggestions) {
    const parsed = item.safeParse(candidate);
    if (!parsed.success) continue;
    const s = parsed.data;
    if (wardrobe.some((w) => sameKind(w, s)) || out.some((o) => sameKind(o, s))) continue;

    const pairsWith = [...new Set(s.pairsWith)].map((n) => picked[n - 1]?.id).filter((id): id is string => !!id);
    if (pairsWith.length === 0) continue;

    const group = groupOf(s.category);
    out.push({
      category: s.category,
      color: s.color,
      pattern: s.pattern,
      fabric: s.fabric,
      ...(s.sleeve && SLEEVE_GROUPS.includes(group) ? { sleeve: s.sleeve } : {}),
      ...(s.length && LENGTH_GROUPS.includes(group) ? { length: s.length } : {}),
      pairsWith,
      reason: shortReason(s.reason),
    });
    if (out.length === MAX_SUGGESTIONS) break;
  }
  return out;
}

/** At most 15 words, one line. */
function shortReason(text: string): string {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const out = words.slice(0, 15).join(" ");
  return out && !/[.!?]$/.test(out) ? `${out}.` : out;
}
