import { colorTone, type Color, type Occasion } from "@/lib/wardrobe/enums";
import type { DayWeather, EngineItem } from "./types";

/** Additive scoring (spec 5.3 step 4, minus the time-of-day rules the planner no longer has). */

const PATTERNED = new Set(["striped", "checked", "floral", "graphic", "other"]);
const LIGHT: Color[] = ["white", "beige", "lightblue", "pink", "yellow"];
const SMART = new Set(["shirt", "blouse", "trousers", "blazer", "dress", "saree", "kurta"]);
const DAY_MS = 24 * 60 * 60 * 1000;

export type ScoreContext = {
  weather: DayWeather;
  occasion: Occasion;
  now: Date;
  /** How many times each bottom/outer is already used in this plan. */
  uses?: Map<string, number>;
  /** 0..1, varies suggestions between plans and swaps. */
  jitter?: number;
};

export function scoreOutfit(items: EngineItem[], ctx: ScoreContext): number {
  let score = 0;

  const accents = new Set(items.flatMap((i) => [i.color, i.secondaryColor]).filter((c): c is Color => !!c && c !== "multi" && colorTone(c) === "accent"));
  score += accents.size <= 1 ? 2 : -2;

  const patterned = items.filter((i) => PATTERNED.has(i.pattern)).length;
  if (patterned >= 2) score -= 4;
  else if (patterned === 1) score += 1;

  for (const item of items) {
    if (ctx.weather.band === "hot" && LIGHT.includes(item.color)) score += 1;
    if (ctx.weather.rainy && item.group === "bottom" && (item.color === "white" || item.color === "beige")) score -= 2;
    if ((ctx.occasion === "formal" || ctx.occasion === "work") && SMART.has(item.category)) score += 2;
    if (item.lastWornAt) {
      const days = (ctx.now.getTime() - new Date(item.lastWornAt).getTime()) / DAY_MS;
      if (days < 3) score -= 3;
      else if (days < 7) score -= 1;
    }
    score -= 2 * (ctx.uses?.get(item.id) ?? 0);
  }
  return score + (ctx.jitter ?? 0);
}

/** Small deterministic pseudo-random number in [0, 1) from a string seed. */
export function seededJitter(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}
