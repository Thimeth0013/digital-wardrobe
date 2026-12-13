import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";

// Swap's AI call is scripted here; everything else (MongoDB, scoring, rules) is real.
const pickReplacementMock = vi.hoisted(() => vi.fn(async (compact: string) => ({ pick: null, quota: false, compact }) as unknown));
vi.mock("@/lib/ai/pick-outfits", () => ({ pickReplacement: pickReplacementMock, pickOutfits: vi.fn() }));
import { getDb, getMongoClient } from "@/lib/db/client";
import { deleteItem, getItem, insertItems, listItems } from "@/lib/db/items";
import { deletePlan, getPlan, insertPlan, listPlans } from "@/lib/db/plans";
import { numberCandidates } from "./compact";
import { buildDayCandidates } from "./generate";
import { assemblePlan } from "./plan";
import { swapOutfit, wearOutfit } from "./plan-service";
import type { DaySettings } from "./types";

const userId = `itest${randomBytes(6).toString("hex")}`;

afterAll(async () => {
  for (const p of await listPlans(userId, 50)) await deletePlan(userId, p.id);
  for (const i of await listItems(userId)) await deleteItem(userId, i.id);
  await (await getDb()).collection("usage").deleteMany({ userId });
  await (await getMongoClient()).close();
});

describe("plans (live MongoDB, no AI)", () => {
  it("swaps without reusing a top from another day, and wearing stamps the items", async () => {
    const a = { status: "active" as const, pattern: "plain" as const, occasions: ["casual" as const] };
    await insertItems(userId, [
      { ...a, category: "tshirt", color: "white", fabric: "cotton", sleeve: "short" },
      { ...a, category: "tshirt", color: "black", fabric: "cotton", sleeve: "short" },
      { ...a, category: "shirt", color: "navy", fabric: "linen", sleeve: "short" },
      { ...a, category: "polo", color: "green", fabric: "cotton", sleeve: "short" },
      { ...a, category: "shorts", color: "beige", fabric: "cotton", length: "short" },
      { ...a, category: "chinos", color: "beige", fabric: "cotton", length: "full" },
    ]);
    const items = await listItems(userId, { status: "active" });
    const settings: DaySettings = { weather: { band: "warm", rainy: false, humid: false }, occasion: "casual", count: 1 };
    const built = [0, 1].map((i) => ({ settings, ...buildDayCandidates(items, settings, { now: new Date(), seed: `s${i}` }) }));
    const outfits = assemblePlan(built, numberCandidates(built.map((d) => d.shown)), null);
    const plan = await insertPlan(userId, {
      aiUsed: false,
      days: built.map((d, i) => ({ settings: d.settings, relaxed: d.relaxed, outfits: outfits[i], skipped: [] })),
    });

    const topOf = (ids: string[]) => ids.find((id) => items.find((i) => i.id === id)?.group === "top");
    const dayTwoTop = topOf(plan.days[1].outfits[0].itemIds);
    const swapped = await swapOutfit(userId, plan.id, 0, plan.days[0].outfits[0].key);
    const newTop = topOf(swapped.days[0].outfits[0].itemIds);
    expect(swapped.days[0].outfits[0].key).not.toBe(plan.days[0].outfits[0].key);
    expect(newTop).not.toBe(dayTwoTop);
    expect(swapped.days[0].skipped).toEqual([plan.days[0].outfits[0].key]);

    const worn = await wearOutfit(userId, plan.id, 1, plan.days[1].outfits[0].key);
    expect(worn.days[1].outfits[0].wornAt).toBeInstanceOf(Date);
    for (const id of plan.days[1].outfits[0].itemIds) expect((await getItem(userId, id))?.lastWornAt).toBeInstanceOf(Date);

    expect(await getPlan(`itest${randomBytes(6).toString("hex")}`, plan.id)).toBeNull(); // other users can't see it
  });
});

describe("swap with a tiny wardrobe (live MongoDB, no AI)", () => {
  it("cycles back through swapped-away outfits, and says so plainly when nothing else exists", async () => {
    const uid = `itest${randomBytes(6).toString("hex")}`;
    const a = { status: "active" as const, pattern: "plain" as const, occasions: ["casual" as const] };
    await insertItems(uid, [
      { ...a, category: "tshirt", color: "white", fabric: "cotton", sleeve: "short" },
      { ...a, category: "tshirt", color: "black", fabric: "cotton", sleeve: "short" },
      { ...a, category: "shorts", color: "beige", fabric: "cotton", length: "short" },
    ]);
    try {
      const items = await listItems(uid, { status: "active" });
      const one: DaySettings = { weather: { band: "warm", rainy: false, humid: false }, occasion: "casual", count: 1 };
      const built = [{ settings: one, ...buildDayCandidates(items, one, { now: new Date(), seed: "t" }) }];
      const plan = await insertPlan(uid, {
        aiUsed: false,
        days: [{ settings: one, relaxed: false, outfits: assemblePlan(built, numberCandidates([built[0].shown]), null)[0], skipped: [] }],
      });
      const first = plan.days[0].outfits[0].key;
      const second = (await swapOutfit(uid, plan.id, 0, first)).days[0].outfits[0].key;
      expect(second).not.toBe(first);
      const third = (await swapOutfit(uid, plan.id, 0, second)).days[0].outfits[0].key;
      expect(third).toBe(first); // only two outfits exist: Swap cycles instead of failing

      const two: DaySettings = { ...one, count: 2 };
      const built2 = [{ settings: two, ...buildDayCandidates(items, two, { now: new Date(), seed: "t" }) }];
      const full = await insertPlan(uid, {
        aiUsed: false,
        days: [{ settings: two, relaxed: false, outfits: assemblePlan(built2, numberCandidates([built2[0].shown]), null)[0], skipped: [] }],
      });
      await expect(swapOutfit(uid, full.id, 0, full.days[0].outfits[0].key)).rejects.toMatchObject({
        code: "no_more_outfits",
        status: 409,
      });
    } finally {
      for (const p of await listPlans(uid, 50)) await deletePlan(uid, p.id);
      for (const i of await listItems(uid)) await deleteItem(uid, i.id);
    }
  });
});

describe("swap with the AI (scripted answer, live MongoDB)", () => {
  it("uses the AI's pick and reason, never an outfit already in the plan, and falls back on a bad pick", async () => {
    const uid = `itest${randomBytes(6).toString("hex")}`;
    const a = { status: "active" as const, pattern: "plain" as const, occasions: ["casual" as const] };
    await insertItems(uid, [
      { ...a, category: "tshirt", color: "white", fabric: "cotton", sleeve: "short" },
      { ...a, category: "tshirt", color: "black", fabric: "cotton", sleeve: "short" },
      { ...a, category: "shirt", color: "navy", fabric: "linen", sleeve: "short" },
      { ...a, category: "polo", color: "green", fabric: "cotton", sleeve: "short" },
      { ...a, category: "shorts", color: "beige", fabric: "cotton", length: "short" },
      { ...a, category: "chinos", color: "beige", fabric: "cotton", length: "full" },
    ]);
    try {
      const items = await listItems(uid, { status: "active" });
      const settings: DaySettings = { weather: { band: "warm", rainy: false, humid: false }, occasion: "casual", count: 1 };
      const built = [0, 1].map((i) => ({ settings, ...buildDayCandidates(items, settings, { now: new Date(), seed: `ai${i}` }) }));
      const plan = await insertPlan(uid, {
        place: "Galle",
        wishes: "something light",
        aiUsed: false,
        days: built.map((d, i) => ({
          settings,
          relaxed: d.relaxed,
          outfits: assemblePlan(built, numberCandidates(built.map((b) => b.shown)), null)[i],
          skipped: [],
        })),
      });
      const before = new Set(plan.days.flatMap((d) => d.outfits.map((o) => o.key)));

      pickReplacementMock.mockResolvedValueOnce({ pick: { n: 2, reason: "Light linen for a warm day by the sea." }, quota: false });
      const swapped = await swapOutfit(uid, plan.id, 0, plan.days[0].outfits[0].key, { useAi: true });
      const out = swapped.days[0].outfits[0];
      expect(out.byAi).toBe(true);
      expect(out.reason).toBe("Light linen for a warm day by the sea.");
      expect(before.has(out.key)).toBe(false);
      const sent = pickReplacementMock.mock.calls.at(-1)![0];
      expect(sent).toContain("Trip: Galle");
      expect(sent).toContain("Their ideas: something light");
      expect(sent).toContain("Replacing: ");
      expect(sent).toContain("Already in the plan:");

      pickReplacementMock.mockResolvedValueOnce({ pick: { n: 99, reason: "made up" }, quota: false });
      const fallback = (await swapOutfit(uid, plan.id, 0, out.key, { useAi: true })).days[0].outfits[0];
      expect(fallback.byAi).toBe(false);
      expect(fallback.key).not.toBe(out.key);
      const inPlanNow = new Set(swapped.days.flatMap((d) => d.outfits.map((o) => o.key)));
      expect(inPlanNow.has(fallback.key)).toBe(false);
    } finally {
      for (const p of await listPlans(uid, 50)) await deletePlan(uid, p.id);
      for (const i of await listItems(uid)) await deleteItem(uid, i.id);
    }
  });
});
