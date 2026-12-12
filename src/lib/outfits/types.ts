import type { Category, Color, Fabric, Group, Occasion, Pattern } from "@/lib/wardrobe/enums";

/** Weather the user picks with chips (owner decision: no lookups). */
export const BANDS = ["hot", "warm", "mild", "cool"] as const;
export type Band = (typeof BANDS)[number];
export type DayWeather = { band: Band; rainy: boolean; humid: boolean };

export type DaySettings = { weather: DayWeather; occasion: Occasion; count: number };

/** The parts of an item the engine reads. */
export type EngineItem = {
  id: string;
  group: Group;
  category: Category;
  color: Color;
  secondaryColor?: Color;
  pattern: Pattern;
  fabric: Fabric;
  warmth: number;
  breathability: number;
  occasions: Occasion[];
  compactLine: string;
  lastWornAt?: Date;
};

/** Where a piece goes in an outfit. "full" pieces (dress, saree...) need no top or bottom. */
export type Slot = "top" | "bottom" | "outer" | "full";

export type Candidate = {
  /** Stable id of the combination: sorted item ids. */
  key: string;
  items: EngineItem[];
  /** The piece that may not repeat within a plan: the top, or the full piece. */
  anchorId: string;
  bottomId?: string;
  outerId?: string;
  score: number;
};
