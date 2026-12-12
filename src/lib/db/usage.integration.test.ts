import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { getDb, getMongoClient } from "./client";
import { consumeQuota, DAILY_LIMITS, refundQuota, usageDay } from "./usage";

const userId = `itest${randomBytes(6).toString("hex")}`;

afterAll(async () => {
  await (await getDb()).collection("usage").deleteMany({ userId });
  await (await getMongoClient()).close();
});

describe("usage caps (live MongoDB)", () => {
  it("allows exactly the daily limit, then refuses, and a refund frees one", async () => {
    const day = new Date("2026-01-01T10:00:00Z");
    const results = [];
    for (let i = 0; i < DAILY_LIMITS.imageGens + 1; i++) results.push(await consumeQuota(userId, "imageGens", day));
    expect(results).toEqual([true, true, true, true, true, false]);

    await refundQuota(userId, "imageGens", day);
    expect(await consumeQuota(userId, "imageGens", day)).toBe(true);
    expect(await consumeQuota(userId, "imageGens", day)).toBe(false);
  });

  it("counts kinds independently and resets on a new day", async () => {
    const day = new Date("2026-01-01T23:59:00Z");
    expect(await consumeQuota(userId, "photos", day)).toBe(true); // imageGens is full, photos isn't
    expect(await consumeQuota(userId, "imageGens", new Date("2026-01-02T00:01:00Z"))).toBe(true);
    expect(usageDay(day)).toBe("2026-01-01");
  });

  it("handles a burst of parallel first requests on a fresh day", async () => {
    const day = new Date("2026-02-01T08:00:00Z");
    const results = await Promise.all(Array.from({ length: 8 }, () => consumeQuota(userId, "imageGens", day)));
    expect(results.filter(Boolean)).toHaveLength(DAILY_LIMITS.imageGens);
  });
});
