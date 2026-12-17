import "server-only";
import { shopResponseSchema } from "@/lib/shop/suggestions";
import { AiQuotaError, generateJson, textModel, ThinkingLevel } from "./gemini";

const PROMPT = `You are a friendly stylist helping someone decide what clothes to buy.
They picked pieces they already own (numbered). Suggest 3 to 5 new clothes to buy that style well with those pieces.
Piece codes: T top, B bottom, O outer layer, P one-piece, X traditional wear; then type/colour/pattern/fabric/sleeves or length/b<breathability 1-5>.
Never suggest something they already own: check the list of what they own, and avoid the same type in the same colour.
Only clothes: no shoes, bags or accessories. Use only the allowed values.
For each suggestion, list which picked pieces (by number) it goes with, and write a reason of at most 15 words in plain, warm language.
If they gave an occasion or their own ideas (budget, style, event), follow them.`;

const BUDGET_MS = 45_000;
/** Retry once only when the first attempt failed fast (busy model, per-minute limit), never after a long wait. */
const RETRY_IF_FAILED_WITHIN_MS = 12_000;
const RETRY_DELAY_MS = 1_500;

/** One Gemini call for purchase ideas, retried once on a fast failure. Throws on failure (AiQuotaError when the quota is used up). */
export async function suggestPurchases(compact: string): Promise<{ raw: unknown; model: string }> {
  const model = textModel();
  const started = Date.now();
  const attempt = (timeoutMs: number) =>
    generateJson({
      model,
      temperature: 0.6,
      schema: shopResponseSchema,
      // Text-only reasoning: low thinking is enough and keeps it fast.
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs,
      parts: [{ text: `${PROMPT}\n\n${compact}` }],
    });
  try {
    return { raw: await attempt(BUDGET_MS), model };
  } catch (err) {
    const elapsed = Date.now() - started;
    if (err instanceof AiQuotaError || elapsed >= RETRY_IF_FAILED_WITHIN_MS) throw err;
    console.error("suggest-purchases failed", elapsed, "ms, retrying:", err instanceof Error ? err.message : err);
    await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
    return { raw: await attempt(BUDGET_MS - elapsed - RETRY_DELAY_MS), model };
  }
}

export { AiQuotaError };
