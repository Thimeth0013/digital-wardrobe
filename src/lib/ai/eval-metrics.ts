import type { ItemAttributes } from "@/lib/wardrobe/schemas";

/** Scoring for scripts/eval-tagging.ts (spec "Evaluation: tagging accuracy"). Pure and unit-tested. */

export type TruthItem = Pick<ItemAttributes, "category" | "color" | "pattern" | "fabric"> &
  Partial<Pick<ItemAttributes, "sleeve" | "length">>;

export const EVAL_FIELDS = ["category", "color", "pattern", "fabric", "sleeve", "length"] as const;
type EvalField = (typeof EVAL_FIELDS)[number];

/** Pass marks before moving past Phase 3. */
export const TARGETS = { recall: 0.9, category: 0.85, color: 0.85, pattern: 0.85, fabric: 0.6 } as const;

const WEIGHTS: Record<EvalField, number> = { category: 3, color: 2, pattern: 1, fabric: 1, sleeve: 0.5, length: 0.5 };

function pairScore(truth: TruthItem, predicted: TruthItem): number {
  return EVAL_FIELDS.reduce((sum, f) => sum + (truth[f] !== undefined && truth[f] === predicted[f] ? WEIGHTS[f] : 0), 0);
}

/** Greedy one-to-one matching of predicted items to the real ones in a photo, best pairs first. */
export function matchItems(truth: TruthItem[], predicted: TruthItem[]): Array<[TruthItem, TruthItem]> {
  const pairs = truth
    .flatMap((t, ti) =>
      predicted
        // A prediction must agree on category or colour to count as finding that garment.
        .map((p, pi) => ({ ti, pi, ok: t.category === p.category || t.color === p.color, score: pairScore(t, p) }))
        .filter((pair) => pair.ok),
    )
    .sort((a, b) => b.score - a.score);

  const usedT = new Set<number>();
  const usedP = new Set<number>();
  const matched: Array<[TruthItem, TruthItem]> = [];
  for (const { ti, pi } of pairs) {
    if (usedT.has(ti) || usedP.has(pi)) continue;
    usedT.add(ti);
    usedP.add(pi);
    matched.push([truth[ti], predicted[pi]]);
  }
  return matched;
}

export type EvalReport = {
  photos: number;
  truthItems: number;
  predictedItems: number;
  matched: number;
  recall: number;
  precision: number;
  /** Accuracy over matched pairs where the truth has a value for the field. */
  fieldAccuracy: Record<EvalField, { correct: number; total: number; accuracy: number }>;
  passes: Record<keyof typeof TARGETS, boolean>;
};

export function scoreEval(photos: Array<{ truth: TruthItem[]; predicted: TruthItem[] }>): EvalReport {
  const fieldAccuracy = Object.fromEntries(
    EVAL_FIELDS.map((f) => [f, { correct: 0, total: 0, accuracy: 0 }]),
  ) as EvalReport["fieldAccuracy"];
  let truthItems = 0;
  let predictedItems = 0;
  let matched = 0;

  for (const photo of photos) {
    truthItems += photo.truth.length;
    predictedItems += photo.predicted.length;
    const pairs = matchItems(photo.truth, photo.predicted);
    matched += pairs.length;
    for (const [t, p] of pairs) {
      for (const f of EVAL_FIELDS) {
        if (t[f] === undefined) continue;
        fieldAccuracy[f].total++;
        if (t[f] === p[f]) fieldAccuracy[f].correct++;
      }
    }
  }
  for (const f of EVAL_FIELDS) {
    const a = fieldAccuracy[f];
    a.accuracy = a.total ? a.correct / a.total : 0;
  }

  const recall = truthItems ? matched / truthItems : 0;
  const precision = predictedItems ? matched / predictedItems : 0;
  return {
    photos: photos.length,
    truthItems,
    predictedItems,
    matched,
    recall,
    precision,
    fieldAccuracy,
    passes: {
      recall: recall >= TARGETS.recall,
      category: fieldAccuracy.category.accuracy >= TARGETS.category,
      color: fieldAccuracy.color.accuracy >= TARGETS.color,
      pattern: fieldAccuracy.pattern.accuracy >= TARGETS.pattern,
      fabric: fieldAccuracy.fabric.accuracy >= TARGETS.fabric,
    },
  };
}
