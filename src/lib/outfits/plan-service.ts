import "server-only";
import { ApiError } from "@/lib/api/errors";
import { pickOutfits, pickReplacement } from "@/lib/ai/pick-outfits";
import { listItems, markItemsWorn } from "@/lib/db/items";
import { getPlan, insertPlan, saveDay, type Plan } from "@/lib/db/plans";
import { compactPlan, compactSwap, numberCandidates } from "./compact";
import { buildDayCandidates, diverseTop, slotOf } from "./generate";
import { assemblePlan, cleanReason } from "./plan";
import { templateReason } from "./reasons";
import type { CreatePlanBody } from "./schemas";
import type { EngineItem } from "./types";

async function activeItems(userId: string): Promise<EngineItem[]> {
  return listItems(userId, { status: "active" });
}

/** Score in code, let the AI pick once for the whole plan, validate and fill, save. */
export async function createPlan(userId: string, body: CreatePlanBody): Promise<Plan> {
  const items = await activeItems(userId);
  if (items.length < 2) {
    throw new ApiError("too_few_items", "Add a top and a bottom first.", 409);
  }
  const now = new Date();
  const seed = now.toISOString();
  const built = body.days.map((settings, i) => ({ settings, ...buildDayCandidates(items, settings, { now, seed: `${seed}:${i}` }) }));
  if (built.every((d) => d.all.length === 0)) {
    throw new ApiError("no_outfits", "No clothes suit this weather.", 422);
  }

  const numbered = numberCandidates(built.map((d) => d.shown));
  const { picks } = await pickOutfits(compactPlan(body.place, built, body.wishes), body.days.length);
  const outfits = assemblePlan(built, numbered, picks);

  return insertPlan(userId, {
    place: body.place || undefined,
    wishes: body.wishes || undefined,
    aiUsed: picks !== null,
    days: built.map((d, i) => ({ settings: d.settings, relaxed: d.relaxed, outfits: outfits[i], skipped: [] })),
  });
}

/**
 * Replace one outfit. With `useAi`, one Gemini call picks from the best fresh options; otherwise (or
 * when the AI fails) the top-scored fresh option is used. Never returns an outfit already anywhere in
 * the plan. Order: fresh (not swapped away before, top not used on another day), then ones swapped
 * away earlier (cycling), then reusing a top from elsewhere (marked `repeated`).
 */
export async function swapOutfit(
  userId: string,
  planId: string,
  dayIndex: number,
  key: string,
  opts: { useAi?: boolean } = {},
): Promise<Plan> {
  const plan = await getPlan(userId, planId);
  const day = plan?.days[dayIndex];
  if (!plan || !day) throw new ApiError("not_found", "Plan not found.", 404);
  const slot = day.outfits.findIndex((o) => o.key === key);
  if (slot < 0) throw new ApiError("not_found", "Outfit not found.", 404);

  const items = await activeItems(userId);
  const byId = new Map(items.map((i) => [i.id, i]));
  const otherOutfits = plan.days.flatMap((d, di) => d.outfits.filter((o) => !(di === dayIndex && o.key === key)));
  const { all } = buildDayCandidates(items, day.settings, { now: new Date(), seed: `${planId}:${dayIndex}:${day.skipped.length}` });

  const inPlan = new Set(plan.days.flatMap((d) => d.outfits.map((o) => o.key)));
  const skipped = new Set(day.skipped);
  // Tops and full pieces already used by other outfits in the plan stay off limits.
  const usedAnchors = new Set(
    otherOutfits.flatMap((o) =>
      o.itemIds.filter((id) => {
        const s = byId.get(id) && slotOf(byId.get(id)!);
        return s === "top" || s === "full";
      }),
    ),
  );
  const fresh = all.filter((c) => !inPlan.has(c.key) && !skipped.has(c.key) && !usedAnchors.has(c.anchorId));

  let next = fresh[0];
  let reason: string | undefined;
  if (opts.useAi && fresh.length > 1) {
    const options = diverseTop(fresh);
    const piecesOf = (ids: string[]) => ids.map((id) => byId.get(id)).filter((i): i is NonNullable<typeof i> => !!i);
    const { pick } = await pickReplacement(
      compactSwap({
        place: plan.place,
        wishes: plan.wishes,
        dayNumber: dayIndex + 1,
        settings: day.settings,
        current: piecesOf(day.outfits[slot].itemIds),
        otherOutfits: otherOutfits.map((o) => piecesOf(o.itemIds)),
        options,
      }),
    );
    const chosen = pick && options[pick.n - 1];
    if (chosen) {
      next = chosen;
      reason = cleanReason(pick.reason) || undefined;
    }
  }

  const cycled = next ? undefined : all.find((c) => !inPlan.has(c.key) && !usedAnchors.has(c.anchorId));
  const reused = next || cycled ? undefined : all.find((c) => !inPlan.has(c.key));
  const replacement = next ?? cycled ?? reused;
  if (!replacement) {
    throw new ApiError("no_more_outfits", "No other outfits for this day.", 409);
  }

  const outfits = [...day.outfits];
  outfits[slot] = {
    key: replacement.key,
    itemIds: replacement.items.map((i) => i.id),
    reason: reason ?? templateReason(replacement, day.settings),
    byAi: Boolean(reason),
    ...(reused ? { repeated: true } : {}),
  };
  // Once every fresh option has been seen, start the cycle again.
  const nextSkipped = next ? [...day.skipped, key] : [key];
  const saved = await saveDay(userId, planId, dayIndex, { ...day, outfits, skipped: nextSkipped });
  if (!saved) throw new ApiError("not_found", "Plan not found.", 404);
  return saved;
}

/** "Wear this": stamp the outfit and its items (recently worn pieces score lower next time). */
export async function wearOutfit(userId: string, planId: string, dayIndex: number, key: string): Promise<Plan> {
  const plan = await getPlan(userId, planId);
  const day = plan?.days[dayIndex];
  const outfit = day?.outfits.find((o) => o.key === key);
  if (!plan || !day || !outfit) throw new ApiError("not_found", "Outfit not found.", 404);
  const now = new Date();
  await markItemsWorn(userId, outfit.itemIds, now);
  const outfits = day.outfits.map((o) => (o.key === key ? { ...o, wornAt: now } : o));
  const saved = await saveDay(userId, planId, dayIndex, { ...day, outfits });
  if (!saved) throw new ApiError("not_found", "Plan not found.", 404);
  return saved;
}
