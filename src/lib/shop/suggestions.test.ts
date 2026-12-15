import { describe, expect, it } from "vitest";
import { finalizeItem } from "@/lib/wardrobe/finalize-item";
import type { ItemAttributes } from "@/lib/wardrobe/schemas";
import { cleanSuggestions, compactShop, createShopSchema, MAX_SUGGESTIONS } from "./suggestions";

let n = 0;
const piece = (a: Partial<ItemAttributes> & Pick<ItemAttributes, "category" | "color">) => {
  const f = finalizeItem({ pattern: "plain", fabric: "cotton", occasions: ["casual"], ...a } as ItemAttributes);
  return { id: `p${++n}`, category: f.category, color: f.color, compactLine: f.compactLine };
};
const chinos = piece({ category: "chinos", color: "beige", length: "full" });
const shirt = piece({ category: "shirt", color: "white", sleeve: "short" });
const jeans = piece({ category: "jeans", color: "blue", fabric: "denim", length: "full" });
const wardrobe = [chinos, shirt, jeans];
const picked = [chinos, shirt];

const s = (over: Record<string, unknown>) => ({
  category: "blazer",
  color: "navy",
  pattern: "plain",
  fabric: "linen",
  sleeve: "long",
  pairsWith: [1, 2],
  reason: "A navy linen blazer smartens both pieces for warm evenings out.",
  ...over,
});

describe("cleanSuggestions", () => {
  it("keeps valid ideas and maps picked-piece numbers to ids", () => {
    const [out] = cleanSuggestions({ suggestions: [s({})] }, picked, wardrobe);
    expect(out).toMatchObject({ category: "blazer", color: "navy", sleeve: "long", pairsWith: [chinos.id, shirt.id] });
  });

  it("drops anything they already own (same type and colour)", () => {
    const out = cleanSuggestions(
      { suggestions: [s({ category: "jeans", color: "blue", fabric: "denim", sleeve: undefined, length: "full" }), s({})] },
      picked,
      wardrobe,
    );
    expect(out.map((o) => o.category)).toEqual(["blazer"]);
  });

  it("drops duplicates, bad values and ideas tied to no picked piece", () => {
    const out = cleanSuggestions(
      { suggestions: [s({}), s({ fabric: "velvet-ish" }), s({ category: "loafers" }), s({ category: "polo", color: "green", pairsWith: [9] }), s({})] },
      picked,
      wardrobe,
    );
    expect(out).toHaveLength(1);
  });

  it("keeps sleeve and length only where they apply, and shortens reasons", () => {
    const [out] = cleanSuggestions(
      { suggestions: [s({ category: "skirt", color: "black", sleeve: "long", length: "knee", reason: "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen" })] },
      picked,
      wardrobe,
    );
    expect(out).not.toHaveProperty("sleeve");
    expect(out.length).toBe("knee");
    expect(out.reason.split(" ")).toHaveLength(15);
  });

  it("returns at most the limit, and [] for junk", () => {
    const many = ["navy", "black", "olive", "grey", "brown", "green", "red"].map((color) => s({ color }));
    expect(cleanSuggestions({ suggestions: many }, picked, wardrobe)).toHaveLength(MAX_SUGGESTIONS);
    expect(cleanSuggestions(null, picked, wardrobe)).toEqual([]);
    expect(cleanSuggestions({ suggestions: "x" }, picked, wardrobe)).toEqual([]);
  });
});

describe("compactShop", () => {
  it("lists the picked pieces by number and what they already own", () => {
    const text = compactShop({ picked, wardrobe: [...wardrobe, chinos], occasion: "work", wishes: "under  5000 rupees" });
    expect(text).toContain("Occasion: work");
    expect(text).toContain("Their ideas: under 5000 rupees");
    expect(text).toContain(`#1 ${chinos.compactLine}`);
    expect(text).toContain(`#2 ${shirt.compactLine}`);
    expect(text).toContain("They already own");
    expect(text.split(chinos.compactLine).length - 1).toBe(2); // once picked, once owned (deduped)
  });
});

describe("createShopSchema", () => {
  it("needs 1 to 6 pieces", () => {
    expect(createShopSchema.safeParse({ itemIds: [] }).success).toBe(false);
    expect(createShopSchema.safeParse({ itemIds: ["a"] }).success).toBe(true);
    expect(createShopSchema.safeParse({ itemIds: Array.from({ length: 7 }, (_, i) => `${i}`) }).success).toBe(false);
  });
});
