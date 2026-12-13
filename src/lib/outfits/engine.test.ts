import { describe, expect, it } from "vitest";
import { finalizeItem } from "@/lib/wardrobe/finalize-item";
import type { ItemAttributes } from "@/lib/wardrobe/schemas";
import { compactPlan, compactSwap, numberCandidates } from "./compact";
import { buildDayCandidates, slotOf, SHOWN_CANDIDATES } from "./generate";
import { assemblePlan, cleanReason } from "./plan";
import type { DaySettings, DayWeather, EngineItem } from "./types";

const now = new Date("2026-12-12T10:00:00Z");
let nextId = 0;
const item = (a: Partial<ItemAttributes> & Pick<ItemAttributes, "category">, extra: Partial<EngineItem> = {}): EngineItem => {
  const f = finalizeItem({ color: "white", pattern: "plain", fabric: "cotton", occasions: ["casual"], ...a } as ItemAttributes);
  return { id: `i${++nextId}`, ...f, ...extra } as EngineItem;
};

/** A 30-piece family wardrobe with a mix of fabrics, colours and occasions. */
function wardrobe(): EngineItem[] {
  return [
    item({ category: "tshirt", color: "white", fabric: "cotton", sleeve: "short" }),
    item({ category: "tshirt", color: "black", fabric: "cotton", sleeve: "short" }),
    item({ category: "tshirt", color: "red", fabric: "polyester", sleeve: "short" }),
    item({ category: "shirt", color: "white", fabric: "linen", sleeve: "short", occasions: ["casual", "work"] }),
    item({ category: "shirt", color: "lightblue", fabric: "linen", sleeve: "long", occasions: ["work", "formal"] }),
    item({ category: "shirt", color: "navy", fabric: "cotton", sleeve: "long", occasions: ["work", "formal"] }),
    item({ category: "polo", color: "green", fabric: "cotton", sleeve: "short" }),
    item({ category: "blouse", color: "pink", fabric: "rayon", sleeve: "short", pattern: "floral", occasions: ["party", "casual"] }),
    item({ category: "tank", color: "yellow", fabric: "cotton", sleeve: "sleeveless" }),
    item({ category: "sweater", color: "grey", fabric: "wool", sleeve: "long" }),
    item({ category: "hoodie", color: "black", fabric: "fleece", sleeve: "long" }),
    item({ category: "jeans", color: "blue", fabric: "denim", length: "full" }),
    item({ category: "shorts", color: "beige", fabric: "cotton", length: "short" }),
    item({ category: "shorts", color: "navy", fabric: "linen", length: "short" }),
    item({ category: "chinos", color: "beige", fabric: "cotton", length: "full", occasions: ["casual", "work"] }),
    item({ category: "trousers", color: "black", fabric: "polyester", length: "full", occasions: ["work", "formal"] }),
    item({ category: "trousers", color: "grey", fabric: "wool", length: "full", occasions: ["formal"] }),
    item({ category: "skirt", color: "black", fabric: "rayon", length: "knee", occasions: ["casual", "party"] }),
    item({ category: "joggers", color: "grey", fabric: "fleece", length: "full", occasions: ["sport", "casual"] }),
    item({ category: "jacket", color: "olive", fabric: "cotton", sleeve: "long" }),
    item({ category: "blazer", color: "navy", fabric: "wool", sleeve: "long", occasions: ["work", "formal"] }),
    item({ category: "cardigan", color: "beige", fabric: "knit", sleeve: "long" }),
    item({ category: "dress", color: "red", fabric: "rayon", sleeve: "sleeveless", length: "knee", pattern: "floral", occasions: ["party", "casual"] }),
    item({ category: "dress", color: "black", fabric: "silk", sleeve: "short", length: "full", occasions: ["formal", "party"] }),
    item({ category: "jumpsuit", color: "olive", fabric: "linen", sleeve: "sleeveless", length: "full" }),
    item({ category: "saree", color: "green", fabric: "silk", occasions: ["festive", "formal"] }),
    item({ category: "kurta", color: "white", fabric: "cotton", occasions: ["festive", "casual"] }),
    item({ category: "sarong", color: "blue", fabric: "cotton", pattern: "checked", occasions: ["casual"] }),
    item({ category: "tshirt", color: "grey", fabric: "linen", sleeve: "short", occasions: ["sport", "casual"] }),
    item({ category: "leggings", color: "black", fabric: "nylon", length: "full", occasions: ["sport"] }),
  ];
}

const day = (over: Omit<Partial<DaySettings>, "weather"> & { weather?: Partial<DayWeather> } = {}): DaySettings => ({
  occasion: "casual",
  count: 1,
  ...over,
  weather: { band: "warm", rainy: false, humid: false, ...over.weather },
});

describe("buildDayCandidates", () => {
  it("never suggests wool, fleece or outer layers on a hot, humid day", () => {
    const { all } = buildDayCandidates(wardrobe(), day({ weather: { band: "hot", humid: true } }), { now, seed: "t" });
    expect(all.length).toBeGreaterThan(0);
    for (const c of all) {
      for (const i of c.items) {
        expect(["wool", "fleece"]).not.toContain(i.fabric);
        expect(slotOf(i)).not.toBe("outer");
        expect(i.warmth).toBeLessThanOrEqual(2);
        if (slotOf(i) === "top" || slotOf(i) === "full") expect(i.breathability).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it("includes a warm layer on cool days", () => {
    const { all } = buildDayCandidates(wardrobe(), day({ weather: { band: "cool" } }), { now, seed: "t" });
    for (const c of all) expect(c.items.some((i) => i.warmth >= 3)).toBe(true);
    expect(all.some((c) => c.outerId)).toBe(true);
  });

  it("favours smart pieces for formal occasions", () => {
    const { shown } = buildDayCandidates(wardrobe(), day({ occasion: "formal", weather: { band: "mild" } }), { now, seed: "t" });
    const smart = ["shirt", "blouse", "trousers", "blazer", "dress", "saree", "kurta"];
    expect(shown[0].items.some((i) => smart.includes(i.category))).toBe(true);
    for (const c of shown) expect(c.items.every((i) => i.occasions.includes("formal"))).toBe(true);
  });

  it("drops the occasion filter when too few pieces match, and says so", () => {
    const { relaxed, all } = buildDayCandidates(wardrobe(), day({ occasion: "sport", weather: { band: "warm" } }), { now, seed: "t" });
    expect(relaxed).toBe(true);
    expect(all.length).toBeGreaterThan(3);
    expect(buildDayCandidates(wardrobe(), day({ occasion: "casual" }), { now, seed: "t" }).relaxed).toBe(false);
  });

  it("shows at most 12, with no more than 2 sharing a top", () => {
    const { shown } = buildDayCandidates(wardrobe(), day({ weather: { band: "mild" } }), { now, seed: "t" });
    expect(shown.length).toBeLessThanOrEqual(SHOWN_CANDIDATES);
    const perAnchor = new Map<string, number>();
    for (const c of shown) perAnchor.set(c.anchorId, (perAnchor.get(c.anchorId) ?? 0) + 1);
    expect(Math.max(...perAnchor.values())).toBeLessThanOrEqual(2);
  });

  it("pushes recently worn pieces down", () => {
    const items = wardrobe();
    const fresh = buildDayCandidates(items, day({ weather: { band: "hot" } }), { now, seed: "t" });
    const topAnchor = fresh.all[0].anchorId;
    const worn = items.map((i) => (i.id === topAnchor ? { ...i, lastWornAt: new Date(now.getTime() - 86_400_000) } : i));
    const after = buildDayCandidates(worn, day({ weather: { band: "hot" } }), { now, seed: "t" });
    expect(after.all[0].anchorId).not.toBe(topAnchor);
  });

  it("keeps the compact LLM input small for a 7-day plan", () => {
    const items = wardrobe();
    const days = Array.from({ length: 7 }, (_, i) => {
      const settings = day({ count: 2, weather: { band: (["hot", "warm", "mild", "cool"] as const)[i % 4] } });
      return { settings, shown: buildDayCandidates(items, settings, { now, seed: `d${i}` }).shown };
    });
    const text = compactPlan("Jaffna", days, "long sleeves in the  morning");
    expect(text).toContain("#1 ");
    expect(text).toContain("Their ideas: long sleeves in the morning");
    expect(text.length / 4).toBeLessThan(3000); // ~tokens
  });
});

describe("assemblePlan", () => {
  const setup = (count: number, n = 3) => {
    const items = wardrobe();
    const days = Array.from({ length: n }, (_, i) => {
      const settings = day({ count, weather: { band: "warm" } });
      const built = buildDayCandidates(items, settings, { now, seed: `d${i}` });
      return { settings, all: built.all, shown: built.shown };
    });
    return { days, numbered: numberCandidates(days.map((d) => d.shown)) };
  };

  it("uses valid AI picks and never repeats a top across days", () => {
    const { days, numbered } = setup(2);
    // The AI picks the same top-heavy first candidate on every day; code must stop repeats.
    const firstOf = (d: number) => [...numbered].find(([, v]) => v.day === d)![0];
    const picks = days.map((_, d) => [{ n: firstOf(d), reason: "Looks great together for a warm day out" }]);
    const plan = assemblePlan(days, numbered, picks);
    expect(plan.map((d) => d.length)).toEqual([2, 2, 2]);
    const anchors = plan.flat().map((o) => o.itemIds[0]);
    const tops = plan.flat().map((o) => days[0].all.find((c) => c.key === o.key) ?? days[1].all.find((c) => c.key === o.key) ?? days[2].all.find((c) => c.key === o.key)).map((c) => c!.anchorId);
    expect(new Set(tops).size).toBe(tops.length);
    expect(anchors.length).toBe(6);
    expect(plan[0][0].byAi).toBe(true);
  });

  it("ignores made-up numbers and numbers from another day, then fills", () => {
    const { days, numbered } = setup(1, 2);
    const dayTwoNumber = [...numbered].find(([, v]) => v.day === 1)![0];
    const plan = assemblePlan(days, numbered, [[{ n: 999, reason: "x" }, { n: dayTwoNumber, reason: "x" }], []]);
    expect(plan[0]).toHaveLength(1);
    expect(plan[0][0].byAi).toBe(false);
    expect(plan[0][0].reason.length).toBeGreaterThan(10);
  });

  it("works with no AI at all (fallback)", () => {
    const { days, numbered } = setup(3, 2);
    const plan = assemblePlan(days, numbered, null);
    expect(plan.flat()).toHaveLength(6);
    expect(plan.flat().every((o) => !o.byAi && o.reason)).toBe(true);
  });

  it("reuses and marks outfits when a tiny wardrobe runs out of tops", () => {
    const tiny = [item({ category: "tshirt" }), item({ category: "jeans", fabric: "denim", length: "full" })];
    const days = [0, 1].map((i) => {
      const settings = day({ weather: { band: "mild" } });
      const built = buildDayCandidates(tiny, settings, { now, seed: `d${i}` });
      return { settings, all: built.all, shown: built.shown };
    });
    const plan = assemblePlan(days, numberCandidates(days.map((d) => d.shown)), null);
    expect(plan[0][0].repeated).toBeUndefined();
    expect(plan[1][0].repeated).toBe(true);
  });
});

describe("cleanReason", () => {
  it("keeps it to 15 words on one line", () => {
    expect(cleanReason("one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen")).toBe(
      "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen.",
    );
    expect(cleanReason("  Light linen\nfor the heat. ")).toBe("Light linen for the heat.");
  });
});

describe("compactSwap", () => {
  it("describes the day, the outfit being replaced, what's taken and the numbered options", () => {
    const items = wardrobe();
    const settings = day({ occasion: "work", weather: { band: "mild" } });
    const { shown } = buildDayCandidates(items, settings, { now, seed: "s" });
    const [current, ...rest] = shown;
    const text = compactSwap({
      place: "Kandy",
      wishes: "long sleeves",
      dayNumber: 2,
      settings,
      current: current.items,
      otherOutfits: [rest[0].items],
      options: rest.slice(1, 4),
    });
    expect(text).toContain("Trip: Kandy");
    expect(text).toContain("Their ideas: long sleeves");
    expect(text).toContain("Day 2 (mild; work)");
    expect(text).toContain(`Replacing: ${current.items.map((i) => i.compactLine).join(" + ")}`);
    expect(text).toContain("Already in the plan:");
    expect(text).toMatch(/#1 .+\n#2 .+\n#3 /);
  });
});
