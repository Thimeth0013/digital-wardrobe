import "server-only";
import { ApiError } from "@/lib/api/errors";
import { AiQuotaError, suggestPurchases } from "@/lib/ai/suggest-purchases";
import { listItems } from "@/lib/db/items";
import { insertShopRequest, type ShopRequest } from "@/lib/db/shop";
import { consumeQuota, refundQuota } from "@/lib/db/usage";
import { cleanSuggestions, compactShop, type CreateShopBody } from "./suggestions";

/**
 * Ask the AI what to buy to style with the picked pieces. The whole active wardrobe goes along so
 * nothing they own is suggested (and cleanSuggestions drops any that slip through). Costs one unit
 * of the daily "suggestions" allowance, given back if the AI fails.
 */
export async function createShopRequest(userId: string, body: CreateShopBody): Promise<ShopRequest> {
  const wardrobe = await listItems(userId, { status: "active" });
  const byId = new Map(wardrobe.map((i) => [i.id, i]));
  const picked = [...new Set(body.itemIds)].map((id) => byId.get(id));
  if (picked.some((p) => !p)) throw new ApiError("invalid_pieces", "Pick pieces from your wardrobe.", 400);
  const pieces = picked as NonNullable<(typeof picked)[number]>[];

  if (!(await consumeQuota(userId, "suggestions"))) {
    throw new ApiError("daily_limit", "Daily AI limit reached. Try tomorrow.", 429);
  }

  let result: Awaited<ReturnType<typeof suggestPurchases>>;
  try {
    result = await suggestPurchases(compactShop({ picked: pieces, wardrobe, occasion: body.occasion, wishes: body.wishes }));
  } catch (err) {
    await refundQuota(userId, "suggestions");
    console.error("suggest-purchases failed:", err instanceof Error ? err.message : err);
    if (err instanceof AiQuotaError) throw new ApiError("ai_quota", "Daily AI limit reached. Try tomorrow.", 429);
    throw new ApiError("ai_busy", "The AI is busy. Try again.", 503);
  }

  const suggestions = cleanSuggestions(result.raw, pieces, wardrobe);
  if (suggestions.length === 0) {
    await refundQuota(userId, "suggestions");
    throw new ApiError("no_ideas", "No new ideas for these pieces. Try others.", 422);
  }
  return insertShopRequest(userId, {
    itemIds: pieces.map((p) => p.id),
    ...(body.occasion ? { occasion: body.occasion } : {}),
    ...(body.wishes ? { wishes: body.wishes } : {}),
    suggestions,
    model: result.model,
  });
}
