import type { Category } from "@/lib/wardrobe/enums";
import { constraintsFor } from "./bands";
import { scoreOutfit, seededJitter, type ScoreContext } from "./score";
import type { Candidate, DaySettings, EngineItem, Slot } from "./types";

/** Build and score outfit combinations for one day (spec 5.3 steps 2-4). Pure. */

const OTHER_SLOT: Partial<Record<Category, Slot>> = { kurta: "top", sarong: "bottom", saree: "full", traditional: "full" };

export function slotOf(item: Pick<EngineItem, "group" | "category">): Slot | null {
  switch (item.group) {
    case "top":
      return "top";
    case "bottom":
      return "bottom";
    case "outer":
      return "outer";
    case "onepiece":
      return "full";
    case "other":
      return OTHER_SLOT[item.category] ?? null;
  }
}

const KEEP = { top: 8, bottom: 8, outer: 3, full: 6 } as const;
/** No more than this many candidates share a top (or full piece), for variety. */
const MAX_PER_ANCHOR = 2;
export const SHOWN_CANDIDATES = 12;

export type DayCandidates = {
  /** Every valid combination, best first (used to fill and swap). */
  all: Candidate[];
  /** The diverse top few the LLM chooses from. */
  shown: Candidate[];
  /** True when the occasion filter had to be dropped for lack of clothes. */
  relaxed: boolean;
};

export function buildDayCandidates(
  items: EngineItem[],
  day: Pick<DaySettings, "weather" | "occasion">,
  ctx: { now: Date; seed: string; uses?: Map<string, number> },
): DayCandidates {
  const rules = constraintsFor(day.weather);
  const fits = (i: EngineItem) => {
    const slot = slotOf(i);
    if (!slot || i.warmth > rules.maxWarmth) return false;
    if ((slot === "top" || slot === "full") && i.breathability < rules.minTopBreathability) return false;
    if (slot === "outer" && rules.outer === "never") return false;
    return true;
  };
  const weatherOk = items.filter(fits);

  const forOccasion = weatherOk.filter((i) => i.occasions.includes(day.occasion));
  const possible = (pool: EngineItem[]) => {
    const n = (s: Slot) => pool.filter((i) => slotOf(i) === s).length;
    return n("top") * n("bottom") + n("full");
  };
  const relaxed = possible(forOccasion) < 3;
  const pool = relaxed ? weatherOk : forOccasion;

  const scoreCtx = (key: string): ScoreContext => ({
    weather: day.weather,
    occasion: day.occasion,
    now: ctx.now,
    uses: ctx.uses,
    jitter: seededJitter(`${ctx.seed}:${key}`),
  });
  // Pre-score single pieces so only the most promising go into combinations.
  const best = (slot: Slot) =>
    pool
      .filter((i) => slotOf(i) === slot)
      .map((i) => ({ i, s: scoreOutfit([i], scoreCtx(i.id)) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, KEEP[slot])
      .map((x) => x.i);
  const [tops, bottoms, outers, fulls] = (["top", "bottom", "outer", "full"] as const).map(best);

  const outerOptions: Array<EngineItem | undefined> =
    rules.outer === "never" ? [undefined] : rules.outer === "optional" ? [undefined, ...outers] : outers.length ? outers : [undefined];

  const bases: EngineItem[][] = [...tops.flatMap((t) => bottoms.map((b) => [t, b])), ...fulls.map((f) => [f])];
  const all: Candidate[] = [];
  for (const base of bases) {
    for (const outer of outerOptions) {
      const parts = outer ? [...base, outer] : base;
      if (rules.needsWarmLayer && !parts.some((p) => p.warmth >= 3)) continue;
      const key = parts.map((p) => p.id).sort().join("+");
      const anchor = base[0];
      all.push({
        key,
        items: parts,
        anchorId: anchor.id,
        bottomId: base.length === 2 ? base[1].id : undefined,
        outerId: outer?.id,
        score: scoreOutfit(parts, scoreCtx(key)),
      });
    }
  }
  all.sort((a, b) => b.score - a.score);

  return { all, shown: diverseTop(all), relaxed };
}

/** The best few candidates (already sorted best first), with at most 2 sharing a top or full piece. */
export function diverseTop(sorted: Candidate[], limit = SHOWN_CANDIDATES): Candidate[] {
  const perAnchor = new Map<string, number>();
  const out: Candidate[] = [];
  for (const c of sorted) {
    const n = perAnchor.get(c.anchorId) ?? 0;
    if (n >= MAX_PER_ANCHOR) continue;
    perAnchor.set(c.anchorId, n + 1);
    out.push(c);
    if (out.length === limit) break;
  }
  return out;
}
