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

/** One Gemini call for purchase ideas. Throws on failure (AiQuotaError when the quota is used up). */
export async function suggestPurchases(compact: string): Promise<{ raw: unknown; model: string }> {
  const model = textModel();
  const raw = await generateJson({
    model,
    temperature: 0.6,
    schema: shopResponseSchema,
    // Text-only reasoning: low thinking is enough (only photo tagging needs the default) and keeps it fast.
    thinkingLevel: ThinkingLevel.LOW,
    timeoutMs: BUDGET_MS,
    parts: [{ text: `${PROMPT}\n\n${compact}` }],
  });
  return { raw, model };
}

export { AiQuotaError };
