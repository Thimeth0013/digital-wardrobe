import { colorTone } from "@/lib/wardrobe/enums";
import type { Candidate, DaySettings } from "./types";

/** Short plain reason when the AI isn't available (fallback) or for code-made swaps. */
export function templateReason(c: Candidate, day: DaySettings): string {
  const weather = {
    hot: "Light and breathable for the heat",
    warm: "Easy and cool for a warm day",
    mild: "Comfortable for mild weather",
    cool: "Warm enough for a cool day",
  }[day.weather.band];
  const accents = c.items.filter((i) => colorTone(i.color) === "accent").length;
  const colours = accents === 0 ? "calm neutral colours" : accents === 1 ? "one colour that stands out" : "bold colours";
  const smart = day.occasion === "work" || day.occasion === "formal" ? ", smart enough for the day" : "";
  return `${weather}, with ${colours}${smart}.`;
}
