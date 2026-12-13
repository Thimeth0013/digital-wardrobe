import "server-only";
import { z } from "zod";
import type { Pick } from "@/lib/outfits/plan";
import { AiQuotaError, generateJson, textModel, ThinkingLevel } from "./gemini";

const PROMPT = `You are a friendly stylist planning someone's outfits, day by day.
Each line is a candidate outfit: #number, then its pieces joined by +.
Piece codes: T top, B bottom, O outer layer, P one-piece, X traditional wear; then type/colour/pattern/fabric/sleeves or length/b<breathability 1-5>.
For each day choose exactly the requested number of different outfits, only from that day's list.
Never use the same top (T or X worn on top) or one-piece (P, X saree) on two days. Bottoms (B) and outer layers (O) may repeat, but spread them out.
Prefer outfits that suit the weather and occasion and look good together.
If they wrote their own ideas, follow them as far as the candidates allow.
For each pick write a reason of at most 15 words in plain, warm language that mentions the weather, occasion or their idea.`;

const pickSchema = z.object({
  days: z.array(
    z.object({
      day: z.int().min(1),
      picks: z.array(z.object({ n: z.int().min(1), reason: z.string() })),
    }),
  ),
});

/** Total time the AI may take before the plan falls back to scoring alone (route limit is 60 s). */
const BUDGET_MS = 40_000;
/** Only retry when the first attempt failed fast (overloaded, per-minute limit), not after a long wait. */
const RETRY_IF_FAILED_WITHIN_MS = 12_000;

/**
 * One LLM call for the whole plan (free-tier friendly), retried once if it fails quickly.
 * Returns picks per day (index 0 = day 1), or null when the AI is unavailable so the caller
 * falls back to top-scored outfits.
 */
export async function pickOutfits(compact: string, dayCount: number): Promise<{ picks: Pick[][] | null; quota: boolean }> {
  const started = Date.now();
  const attempt = async (timeoutMs: number) => {
    const raw = await generateJson({
      model: textModel(),
      temperature: 0.4,
      thinkingLevel: ThinkingLevel.LOW,
      schema: pickSchema,
      timeoutMs,
      parts: [{ text: `${PROMPT}\n\n${compact}` }],
    });
    const parsed = pickSchema.safeParse(raw);
    if (!parsed.success) throw new Error(`pick-outfits: unexpected shape ${JSON.stringify(raw).slice(0, 200)}`);
    return parsed.data;
  };

  let data: z.infer<typeof pickSchema> | null = null;
  try {
    data = await attempt(BUDGET_MS);
  } catch (err) {
    if (err instanceof AiQuotaError) return { picks: null, quota: true };
    const elapsed = Date.now() - started;
    console.error("pick-outfits failed", elapsed, "ms:", err instanceof Error ? err.message : err);
    if (elapsed < RETRY_IF_FAILED_WITHIN_MS) {
      try {
        data = await attempt(BUDGET_MS - elapsed);
      } catch (retryErr) {
        console.error("pick-outfits retry failed:", retryErr instanceof Error ? retryErr.message : retryErr);
        return { picks: null, quota: retryErr instanceof AiQuotaError };
      }
    } else {
      return { picks: null, quota: false };
    }
  }

  const picks: Pick[][] = Array.from({ length: dayCount }, () => []);
  for (const d of data.days) if (d.day >= 1 && d.day <= dayCount) picks[d.day - 1].push(...d.picks);
  return { picks, quota: false };
}

const SWAP_PROMPT = `You are a friendly stylist replacing one outfit in someone's plan.
Each numbered line is an option: pieces joined by +, coded as above (T top, B bottom, O outer layer, P one-piece, X traditional wear; then type/colour/pattern/fabric/sleeves or length/b<breathability 1-5>).
Choose exactly one option that suits the day's weather and occasion, looks good together, and is clearly different from the outfit being replaced and from the outfits already in the plan.
If they wrote their own ideas, follow them as far as the options allow.
Write a reason of at most 15 words in plain, warm language.`;

const swapSchema = z.object({ n: z.int().min(1), reason: z.string() });
const SWAP_BUDGET_MS = 30_000;

/** One LLM call to pick a replacement outfit. Returns null when the AI is unavailable (caller falls back). */
export async function pickReplacement(compact: string): Promise<{ pick: Pick | null; quota: boolean }> {
  try {
    const raw = await generateJson({
      model: textModel(),
      temperature: 0.5,
      thinkingLevel: ThinkingLevel.LOW,
      schema: swapSchema,
      timeoutMs: SWAP_BUDGET_MS,
      parts: [{ text: `${SWAP_PROMPT}\n\n${compact}` }],
    });
    const parsed = swapSchema.safeParse(raw);
    return { pick: parsed.success ? parsed.data : null, quota: false };
  } catch (err) {
    console.error("pick-replacement failed:", err instanceof Error ? err.message : err);
    return { pick: null, quota: err instanceof AiQuotaError };
  }
}
