import { describe, expect, it } from "vitest";
import { matchItems, scoreEval, type TruthItem } from "./eval-metrics";

const t = (over: Partial<TruthItem> = {}): TruthItem => ({
  category: "shirt",
  color: "white",
  pattern: "plain",
  fabric: "cotton",
  ...over,
});

describe("matchItems", () => {
  it("pairs each real garment with its best prediction, one-to-one", () => {
    const truth = [t({ category: "shirt", color: "white" }), t({ category: "jeans", color: "blue", fabric: "denim" })];
    const predicted = [t({ category: "jeans", color: "blue", fabric: "denim" }), t({ category: "shirt", color: "white" })];
    const pairs = matchItems(truth, predicted);
    expect(pairs).toHaveLength(2);
    for (const [real, guess] of pairs) expect(guess.category).toBe(real.category);
  });

  it("does not count a prediction that matches neither category nor colour", () => {
    expect(matchItems([t({ category: "shirt", color: "white" })], [t({ category: "skirt", color: "red" })])).toEqual([]);
  });

  it("counts a colour-only match as found (category wrong)", () => {
    expect(matchItems([t({ category: "shirt" })], [t({ category: "blouse" })])).toHaveLength(1);
  });
});

describe("scoreEval", () => {
  it("reports recall, precision and per-field accuracy against the targets", () => {
    const report = scoreEval([
      {
        truth: [t(), t({ category: "jeans", color: "blue", fabric: "denim", length: "full" })],
        predicted: [t({ fabric: "linen" }), t({ category: "jeans", color: "blue", fabric: "denim", length: "full" }), t({ category: "hoodie", color: "red" })],
      },
      { truth: [t({ category: "dress", color: "red", pattern: "floral" })], predicted: [] },
    ]);
    expect(report).toMatchObject({ photos: 2, truthItems: 3, predictedItems: 3, matched: 2 });
    expect(report.recall).toBeCloseTo(2 / 3);
    expect(report.precision).toBeCloseTo(2 / 3);
    expect(report.fieldAccuracy.category).toEqual({ correct: 2, total: 2, accuracy: 1 });
    expect(report.fieldAccuracy.fabric.accuracy).toBe(0.5);
    expect(report.fieldAccuracy.length).toEqual({ correct: 1, total: 1, accuracy: 1 });
    expect(report.fieldAccuracy.sleeve.total).toBe(0);
    expect(report.passes).toEqual({ recall: false, category: true, color: true, pattern: true, fabric: false });
  });
});
