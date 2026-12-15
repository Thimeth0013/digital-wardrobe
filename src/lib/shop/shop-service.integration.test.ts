import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";

// The AI call is scripted; MongoDB, quota and cleaning are real.
const suggestMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ai/suggest-purchases", async () => {
  const { AiQuotaError } = await import("@/lib/ai/gemini");
  return { suggestPurchases: suggestMock, AiQuotaError };
});
import { AiQuotaError } from "@/lib/ai/gemini";
import { getDb, getMongoClient } from "@/lib/db/client";
import { deleteItem, insertItems, listItems } from "@/lib/db/items";
import { deleteShopRequest, getShopRequest, listShopRequests } from "@/lib/db/shop";
import { createShopRequest } from "./shop-service";

const userId = `itest${randomBytes(6).toString("hex")}`;
const usedToday = async () =>
  ((await (await getDb()).collection("usage").findOne({ userId })) as { suggestions?: number } | null)?.suggestions ?? 0;

afterAll(async () => {
  for (const r of await listShopRequests(userId, 50)) await deleteShopRequest(userId, r.id);
  for (const i of await listItems(userId)) await deleteItem(userId, i.id);
  await (await getDb()).collection("usage").deleteMany({ userId });
  await (await getMongoClient()).close();
});

describe("shop ideas (live MongoDB, scripted AI)", () => {
  it("saves new ideas, drops what they own, and refunds on AI failure", async () => {
    const a = { status: "active" as const, pattern: "plain" as const, occasions: ["casual" as const] };
    await insertItems(userId, [
      { ...a, category: "chinos", color: "beige", fabric: "cotton", length: "full" },
      { ...a, category: "tshirt", color: "white", fabric: "cotton", sleeve: "short" },
    ]);
    const [chinos, tee] = (await listItems(userId, { status: "active" })).sort((x, y) => x.category.localeCompare(y.category));

    suggestMock.mockResolvedValueOnce({
      model: "scripted",
      raw: {
        suggestions: [
          { category: "shirt", color: "navy", pattern: "plain", fabric: "linen", sleeve: "long", pairsWith: [1], reason: "Navy lifts beige." },
          { category: "tshirt", color: "white", pattern: "plain", fabric: "cotton", sleeve: "short", pairsWith: [1], reason: "Owned already." },
        ],
      },
    });
    const saved = await createShopRequest(userId, { itemIds: [chinos.id], occasion: "casual" });
    expect(saved.suggestions.map((s) => `${s.category}:${s.color}`)).toEqual(["shirt:navy"]);
    expect(saved.suggestions[0].pairsWith).toEqual([chinos.id]);
    expect(suggestMock.mock.calls[0][0]).toContain("Occasion:");
    expect(await usedToday()).toBe(1);
    expect((await getShopRequest(userId, saved.id))?.itemIds).toEqual([chinos.id]);
    expect(await getShopRequest(`itest${randomBytes(6).toString("hex")}`, saved.id)).toBeNull();

    suggestMock.mockRejectedValueOnce(new AiQuotaError("429"));
    await expect(createShopRequest(userId, { itemIds: [chinos.id, tee.id] })).rejects.toMatchObject({ status: 429, code: "ai_quota" });
    expect(await usedToday()).toBe(1); // refunded

    await expect(createShopRequest(userId, { itemIds: ["nope"] })).rejects.toMatchObject({ status: 400 });
  });
});
