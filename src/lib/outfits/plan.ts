import { templateReason } from "./reasons";
import type { Candidate, DaySettings } from "./types";

/**
 * Turn the LLM's picks into a valid plan, and fill whatever it got wrong or left out.
 * Rules: a top or full piece (the "anchor") is used once in the whole plan; bottoms and outer
 * layers may repeat but each repeat costs 2 points when filling. If a day runs out of fresh
 * anchors, the best remaining outfit is reused and marked `repeated`.
 */

export type PlannedOutfit = { key: string; itemIds: string[]; reason: string; repeated?: boolean; byAi: boolean };
export type Pick = { n: number; reason: string };

export function assemblePlan(
  days: Array<{ settings: DaySettings; all: Candidate[] }>,
  numbered: Map<number, { day: number; candidate: Candidate }>,
  picksByDay: Pick[][] | null,
): PlannedOutfit[][] {
  const usedAnchors = new Set<string>();
  const uses = new Map<string, number>();
  const take = (c: Candidate) => {
    usedAnchors.add(c.anchorId);
    for (const id of [c.bottomId, c.outerId]) if (id) uses.set(id, (uses.get(id) ?? 0) + 1);
  };
  const adjusted = (c: Candidate) =>
    c.score - 2 * ((c.bottomId ? (uses.get(c.bottomId) ?? 0) : 0) + (c.outerId ? (uses.get(c.outerId) ?? 0) : 0));

  return days.map(({ settings, all }, dayIndex) => {
    const chosen: PlannedOutfit[] = [];
    const keys = new Set<string>();

    for (const pick of picksByDay?.[dayIndex] ?? []) {
      if (chosen.length >= settings.count) break;
      const hit = numbered.get(pick.n);
      if (!hit || hit.day !== dayIndex) continue; // number from another day or made up
      const c = hit.candidate;
      if (keys.has(c.key) || usedAnchors.has(c.anchorId)) continue;
      take(c);
      keys.add(c.key);
      chosen.push({ key: c.key, itemIds: c.items.map((i) => i.id), reason: cleanReason(pick.reason) || templateReason(c, settings), byAi: true });
    }

    while (chosen.length < settings.count) {
      const fresh = all.filter((c) => !keys.has(c.key) && !usedAnchors.has(c.anchorId)).sort((a, b) => adjusted(b) - adjusted(a))[0];
      const fallback = fresh ?? all.find((c) => !keys.has(c.key));
      if (!fallback) break; // wardrobe too small for this many outfits
      take(fallback);
      keys.add(fallback.key);
      chosen.push({
        key: fallback.key,
        itemIds: fallback.items.map((i) => i.id),
        reason: templateReason(fallback, settings),
        byAi: false,
        ...(fresh ? {} : { repeated: true }),
      });
    }
    return chosen;
  });
}

/** At most 15 words, one line. */
export function cleanReason(text: string): string {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const out = words.slice(0, 15).join(" ");
  return out && !/[.!?]$/.test(out) ? `${out}.` : out;
}
