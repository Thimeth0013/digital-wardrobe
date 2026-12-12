import type { Candidate, DaySettings } from "./types";

/** Compact LLM input (spec 5.3 step 5): one line per candidate, request-local numbers, no ids. */

export function weatherWords(day: Pick<DaySettings, "weather">): string {
  const w = day.weather;
  // Rainy/humid are no longer offered in the UI; old plans may still carry them.
  return [w.band, w.humid && "humid", w.rainy && "rain likely"].filter(Boolean).join(", ");
}

/** Candidate numbers are unique across the whole plan: day 1 gets #1.., day 2 continues. */
export function numberCandidates(days: Candidate[][]): Map<number, { day: number; candidate: Candidate }> {
  const map = new Map<number, { day: number; candidate: Candidate }>();
  let n = 1;
  days.forEach((list, day) => list.forEach((candidate) => map.set(n++, { day, candidate })));
  return map;
}

export function compactPlan(
  place: string | undefined,
  days: Array<{ settings: DaySettings; shown: Candidate[] }>,
  wishes?: string,
): string {
  const lines: string[] = [];
  if (place) lines.push(`Trip: ${place}`);
  if (wishes) lines.push(`Their ideas: ${wishes.replace(/\s+/g, " ")}`);
  let n = 1;
  days.forEach(({ settings, shown }, i) => {
    lines.push(`Day ${i + 1} (${weatherWords(settings)}; ${settings.occasion}; choose ${settings.count}):`);
    for (const c of shown) lines.push(`#${n++} ${c.items.map((it) => it.compactLine).join(" + ")}`);
  });
  return lines.join("\n");
}
