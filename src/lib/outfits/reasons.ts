import { colorTone } from "@/lib/wardrobe/enums";
import type { Candidate, DaySettings } from "./types";

/** Short plain reason when the AI isn't available (fallback) or for code-made swaps. */
export function templateReason(c: Candidate, day: DaySettings): string {
  const weather = {
    hot: "Light for the heat",
    warm: "Cool for a warm day",
    mild: "Good for mild weather",
    cool: "Warm for a cool day",
  }[day.weather.band];
  const accents = c.items.filter((i) => colorTone(i.color) === "accent").length;
  const colours = accents === 0 ? "neutral colours" : accents === 1 ? "one accent colour" : "bold colours";
  const smart = day.occasion === "work" || day.occasion === "formal" ? ", smart" : "";
  return `${weather}, ${colours}${smart}.`;
}
