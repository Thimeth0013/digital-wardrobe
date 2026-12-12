import type { Fabric } from "./enums";

/** Spec section 4 fabric table. Warmth and breathability on a 1-5 scale. */
export const FABRIC_PROPS: Record<Fabric, { warmth: number; breathability: number }> = {
  linen: { warmth: 1, breathability: 5 },
  cotton: { warmth: 2, breathability: 4 },
  rayon: { warmth: 2, breathability: 4 },
  silk: { warmth: 2, breathability: 3 },
  nylon: { warmth: 2, breathability: 2 },
  denim: { warmth: 3, breathability: 2 },
  polyester: { warmth: 3, breathability: 1 },
  blend: { warmth: 3, breathability: 3 },
  unknown: { warmth: 3, breathability: 3 },
  knit: { warmth: 4, breathability: 3 },
  leather: { warmth: 4, breathability: 1 },
  wool: { warmth: 5, breathability: 2 },
  fleece: { warmth: 5, breathability: 1 },
};
