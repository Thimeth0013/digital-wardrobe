import { describe, expect, it } from "vitest";
import { CATEGORIES_BY_GROUP, FABRICS, LENGTHS, SLEEVES, type Fabric } from "./enums";
import { finalizeItem } from "./finalize-item";
import type { ItemAttributes } from "./schemas";

// The spec's fabric table, written out independently of fabrics.ts so a typo there fails here.
const SPEC_TABLE: Record<Fabric, [warmth: number, breathability: number]> = {
  linen: [1, 5],
  cotton: [2, 4],
  rayon: [2, 4],
  silk: [2, 3],
  nylon: [2, 2],
  denim: [3, 2],
  polyester: [3, 1],
  blend: [3, 3],
  unknown: [3, 3],
  knit: [4, 3],
  leather: [4, 1],
  wool: [5, 2],
  fleece: [5, 1],
};
const SLEEVE_ADJ = { sleeveless: -1, short: 0, threequarter: 0, long: 1 } as const;
const LENGTH_ADJ = { short: -1, knee: 0, full: 1 } as const;
const clamp = (n: number) => Math.min(5, Math.max(1, n));

const base = (over: Partial<ItemAttributes>): ItemAttributes => ({
  category: "tshirt",
  color: "white",
  pattern: "plain",
  fabric: "cotton",
  occasions: ["casual"],
  ...over,
});

describe("finalizeItem warmth and breathability", () => {
  it("covers every fabric", () => {
    expect(Object.keys(SPEC_TABLE).sort()).toEqual([...FABRICS].sort());
  });

  for (const fabric of FABRICS) {
    const [fw, fb] = SPEC_TABLE[fabric];

    it(`${fabric}: every sleeve on a top`, () => {
      for (const sleeve of [undefined, ...SLEEVES]) {
        const out = finalizeItem(base({ category: "shirt", fabric, sleeve }));
        expect(out.warmth).toBe(clamp(fw + (sleeve ? SLEEVE_ADJ[sleeve] : 0)));
        expect(out.breathability).toBe(fb);
      }
    });

    it(`${fabric}: every length on a bottom`, () => {
      for (const length of [undefined, ...LENGTHS]) {
        const out = finalizeItem(base({ category: "trousers", fabric, length }));
        expect(out.warmth).toBe(clamp(fw + (length ? LENGTH_ADJ[length] : 0)));
        expect(out.breathability).toBe(fb);
      }
    });

    it(`${fabric}: every sleeve x length on a one-piece`, () => {
      for (const sleeve of [undefined, ...SLEEVES]) {
        for (const length of [undefined, ...LENGTHS]) {
          const out = finalizeItem(base({ category: "dress", fabric, sleeve, length }));
          const expected = clamp(fw + (sleeve ? SLEEVE_ADJ[sleeve] : 0) + (length ? LENGTH_ADJ[length] : 0));
          expect(out.warmth).toBe(expected);
          expect(out.breathability).toBe(fb);
        }
      }
    });
  }

  it("clamps at both ends", () => {
    expect(finalizeItem(base({ category: "dress", fabric: "linen", sleeve: "sleeveless", length: "short" })).warmth).toBe(1);
    expect(finalizeItem(base({ category: "dress", fabric: "wool", sleeve: "long", length: "full" })).warmth).toBe(5);
  });
});

describe("finalizeItem derived and cleaned fields", () => {
  it("derives the group from the category for every category", () => {
    for (const [group, categories] of Object.entries(CATEGORIES_BY_GROUP)) {
      for (const category of categories) {
        expect(finalizeItem(base({ category })).group).toBe(group);
      }
    }
  });

  it("drops sleeve on bottoms and length on tops, and ignores them for warmth", () => {
    const bottom = finalizeItem(base({ category: "jeans", fabric: "denim", sleeve: "long", length: "full" }));
    expect(bottom).not.toHaveProperty("sleeve");
    expect(bottom.warmth).toBe(4);

    const top = finalizeItem(base({ category: "tshirt", sleeve: "short", length: "full" }));
    expect(top).not.toHaveProperty("length");
    expect(top.warmth).toBe(2);
  });

  it("drops both sleeve and length for the other group", () => {
    const out = finalizeItem(base({ category: "saree", fabric: "silk", sleeve: "long", length: "full" }));
    expect(out).not.toHaveProperty("sleeve");
    expect(out).not.toHaveProperty("length");
    expect(out.warmth).toBe(2);
  });

  it("drops a secondary colour equal to the main colour", () => {
    expect(finalizeItem(base({ color: "red", secondaryColor: "red" }))).not.toHaveProperty("secondaryColor");
  });

  it("builds the compact line in the spec's format", () => {
    expect(finalizeItem(base({ category: "shirt", fabric: "linen", sleeve: "short" })).compactLine).toBe(
      "T:shirt/white/plain/linen/short/b5",
    );
    expect(finalizeItem(base({ category: "chinos", color: "beige", length: "full" })).compactLine).toBe(
      "B:chinos/beige/plain/cotton/full/b4",
    );
    expect(
      finalizeItem(base({ category: "dress", color: "navy", secondaryColor: "white", pattern: "floral", fabric: "rayon", sleeve: "short", length: "knee" }))
        .compactLine,
    ).toBe("P:dress/navy+white/floral/rayon/short/knee/b4");
  });

  it("keeps non-derived fields and overwrites stale derived ones", () => {
    const stale = { ...base({ category: "shirt" }), warmth: 5, breathability: 1, compactLine: "old", group: "bottom" as const, extra: 1 };
    const out = finalizeItem(stale);
    expect(out).toMatchObject({ group: "top", warmth: 2, breathability: 4, extra: 1 });
    expect(out.compactLine).not.toBe("old");
  });
});

describe("finalizeItem exact colours", () => {
  it("derives the named colour from colorHex and keeps the exact value", () => {
    const out = finalizeItem(base({ color: "white", colorHex: "#000080" }));
    expect(out.color).toBe("navy");
    expect(out.colorHex).toBe("#000080");
    expect(out.compactLine).toContain("/navy/");
  });
});

describe("finalizeItem mixed colours", () => {
  it("derives the secondary colour from the first extra exact colour", () => {
    const out = finalizeItem(base({ category: "shirt", colorHex: "#1e2a4a", accentHexes: ["#ffffff", "#d62828"], sleeve: "long" }));
    expect(out).toMatchObject({ color: "navy", secondaryColor: "white", accentHexes: ["#ffffff", "#d62828"] });
    expect(out.compactLine).toBe("T:shirt/navy+white/plain/cotton/long/b4");
  });
});
