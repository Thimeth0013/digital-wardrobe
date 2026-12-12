import "server-only";
import { ApiError } from "@/lib/api/errors";
import { pickOutfits } from "@/lib/ai/pick-outfits";
import { listItems, markItemsWorn } from "@/lib/db/items";
import { getPlan, insertPlan, saveDay, type Plan } from "@/lib/db/plans";
import { compactPlan, numberCandidates } from "./compact";
import { buildDayCandidates, slotOf } from "./generate";
import { assemblePlan } from "./plan";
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
    throw new ApiError("too_few_items", "Add a few more clothes first, at least a top and a bottom.", 409);
  }
  const now = new Date();
  const seed = now.toISOString();
  const built = body.days.map((settings, i) => ({ settings, ...buildDayCandidates(items, settings, { now, seed: `${seed}:${i}` }) }));
  if (built.every((d) => d.all.length === 0)) {
    throw new ApiError("no_outfits", "None of your clothes suit that weather yet. Try another weather choice.", 422);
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

/** Replace one outfit with the next best one (code only, no AI call), keeping plan rules. */
export async function swapOutfit(userId: string, planId: string, dayIndex: number, key: string): Promise<Plan> {
  const plan = await getPlan(userId, planId);
  const day = plan?.days[dayIndex];
  if (!plan || !day) throw new ApiError("not_found", "That plan no longer exists.", 404);
  const slot = day.outfits.findIndex((o) => o.key === key);
  if (slot < 0) throw new ApiError("not_found", "That outfit is no longer in the plan.", 404);

  const items = await activeItems(userId);
  const byId = new Map(items.map((i) => [i.id, i]));
  const otherOutfits = plan.days.flatMap((d, di) => d.outfits.filter((o) => !(di === dayIndex && o.key === key)));
  const { all } = buildDayCandidates(items, day.settings, { now: new Date(), seed: `${planId}:${dayIndex}:${day.skipped.length}` });
  // Tops and full pieces already used elsewhere in the plan stay off limits.
  const usedAnchors = new Set(
    otherOutfits.flatMap((o) =>
      o.itemIds.filter((id) => {
        const slot = byId.get(id) && slotOf(byId.get(id)!);
        return slot === "top" || slot === "full";
      }),
    ),
  );
  // Best option first: fresh, then ones swapped away earlier (cycling), then reusing a top from
  // elsewhere in the plan (marked), so Swap always shows something while anything is left.
  const onDay = new Set(day.outfits.map((o) => o.key));
  const skipped = new Set(day.skipped);
  const fresh = all.find((c) => !onDay.has(c.key) && !skipped.has(c.key) && !usedAnchors.has(c.anchorId));
  const cycled = all.find((c) => !onDay.has(c.key) && !usedAnchors.has(c.anchorId));
  const reused = all.find((c) => !onDay.has(c.key));
  const next = fresh ?? cycled ?? reused;
  if (!next) {
    throw new ApiError("no_more_outfits", "There are no other outfits for this day yet. Add more clothes for more ideas.", 409);
  }

  const outfits = [...day.outfits];
  outfits[slot] = {
    key: next.key,
    itemIds: next.items.map((i) => i.id),
    reason: templateReason(next, day.settings),
    byAi: false,
    ...(fresh || cycled ? {} : { repeated: true }),
  };
  // Once everything has been seen, start the cycle again.
  const nextSkipped = fresh ? [...day.skipped, key] : [key];
  const saved = await saveDay(userId, planId, dayIndex, { ...day, outfits, skipped: nextSkipped });
  if (!saved) throw new ApiError("not_found", "That plan no longer exists.", 404);
  return saved;
}

/** "Wear this": stamp the outfit and its items (recently worn pieces score lower next time). */
export async function wearOutfit(userId: string, planId: string, dayIndex: number, key: string): Promise<Plan> {
  const plan = await getPlan(userId, planId);
  const day = plan?.days[dayIndex];
  const outfit = day?.outfits.find((o) => o.key === key);
  if (!plan || !day || !outfit) throw new ApiError("not_found", "That outfit is no longer in the plan.", 404);
  const now = new Date();
  await markItemsWorn(userId, outfit.itemIds, now);
  const outfits = day.outfits.map((o) => (o.key === key ? { ...o, wornAt: now } : o));
  const saved = await saveDay(userId, planId, dayIndex, { ...day, outfits });
  if (!saved) throw new ApiError("not_found", "That plan no longer exists.", 404);
  return saved;
}
