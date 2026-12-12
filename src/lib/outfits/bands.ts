import type { DayWeather } from "./types";

/**
 * Heat band rules (spec 5.3 step 1). The band comes from the user's weather chips.
 * Humid hot/warm days require breathable tops.
 */
export type BandConstraints = {
  maxWarmth: number;
  minTopBreathability: number;
  outer: "never" | "optional" | "recommended";
  /** At least one piece with warmth 3 or more. */
  needsWarmLayer: boolean;
};

export function constraintsFor(weather: DayWeather): BandConstraints {
  const humidHeat = weather.humid && (weather.band === "hot" || weather.band === "warm");
  switch (weather.band) {
    case "hot":
      return { maxWarmth: 2, minTopBreathability: 4, outer: "never", needsWarmLayer: false };
    case "warm":
      return { maxWarmth: 3, minTopBreathability: humidHeat ? 4 : 3, outer: "never", needsWarmLayer: false };
    case "mild":
      return { maxWarmth: 4, minTopBreathability: 0, outer: "optional", needsWarmLayer: false };
    case "cool":
      return { maxWarmth: 5, minTopBreathability: 0, outer: "recommended", needsWarmLayer: true };
  }
}
