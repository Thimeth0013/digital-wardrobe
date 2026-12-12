import "server-only";
import { ApiError as GenAIApiError, GoogleGenAI, ThinkingLevel, type Part } from "@google/genai";
import { z } from "zod";

export { ThinkingLevel };

/** The provider's quota (free-tier daily/minute limit) is used up. Retrying now won't help. */
export class AiQuotaError extends Error {
  constructor(cause?: unknown) {
    super("Gemini quota exhausted", { cause });
    this.name = "AiQuotaError";
  }
}

let client: GoogleGenAI | undefined;

function genai(): GoogleGenAI {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY is not set. Add it to .env.local (see .env.example).");
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

export function textModel(): string {
  const model = process.env.GEMINI_TEXT_MODEL;
  if (!model) throw new Error("GEMINI_TEXT_MODEL is not set. Add it to .env.local (see .env.example).");
  return model;
}

/** JSON Schema for Gemini's structured output, generated from a zod schema (single source of truth). */
export function toGeminiSchema(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { io: "input" }) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

/**
 * One structured-output call. Returns the parsed JSON, unvalidated: callers validate with zod
 * so they can keep the good parts of a partly bad answer.
 */
export async function generateJson(opts: {
  model: string;
  parts: Part[];
  schema: z.ZodType;
  temperature?: number;
  /**
   * Less thinking is faster but less accurate. Tagging keeps the model default: on a test
   * flat-lay, LOW saved ~4 s of ~23 s but misread jeans as cotton shorts.
   */
  thinkingLevel?: ThinkingLevel;
  /** Give up after this long (the route has a 60 s limit). */
  timeoutMs?: number;
}): Promise<unknown> {
  try {
    const res = await genai().models.generateContent({
      model: opts.model,
      contents: [{ role: "user", parts: opts.parts }],
      config: {
        temperature: opts.temperature ?? 0.1,
        responseMimeType: "application/json",
        responseJsonSchema: toGeminiSchema(opts.schema),
        ...(opts.thinkingLevel ? { thinkingConfig: { thinkingLevel: opts.thinkingLevel } } : {}),
        ...(opts.timeoutMs ? { abortSignal: AbortSignal.timeout(opts.timeoutMs) } : {}),
      },
    });
    const text = res.text;
    if (!text) throw new Error("Gemini returned no text");
    return JSON.parse(text);
  } catch (err) {
    if (err instanceof GenAIApiError && err.status === 429) throw new AiQuotaError(err);
    throw err;
  }
}
