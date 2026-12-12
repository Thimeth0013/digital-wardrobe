import "server-only";
import { AiQuotaError, generateJson, textModel } from "./gemini";
import { cleanTaggingResponse, TAGGING_PROMPT, taggingResponseSchema, type TaggedItem } from "./tagging";

const RETRY_DELAY_MS = 2000;

/**
 * One Gemini call per photo, many items per call (spec 5.1). Retries once after 2 s,
 * except when the quota is exhausted. Throws on final failure; the caller decides what the user sees.
 */
export async function tagPhoto(jpeg: Buffer): Promise<{ items: TaggedItem[]; model: string }> {
  const model = textModel();
  const call = () =>
    generateJson({
      model,
      temperature: 0.1,
      schema: taggingResponseSchema,
      parts: [{ inlineData: { mimeType: "image/jpeg", data: jpeg.toString("base64") } }, { text: TAGGING_PROMPT }],
    });

  let raw: unknown;
  try {
    raw = await call();
  } catch (err) {
    if (err instanceof AiQuotaError) throw err;
    await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
    raw = await call();
  }
  return { items: cleanTaggingResponse(raw), model };
}
