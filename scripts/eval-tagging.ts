/**
 * Tagging accuracy eval (spec "Evaluation: tagging accuracy").
 *
 *   npm run eval:tagging                # reads eval/photos/ and eval/truth.json
 *   npm run eval:tagging -- --dir other/folder --delay 15000
 *
 * eval/ is gitignored (personal photos). eval/truth.json lists the real garments per photo:
 *   {
 *     "IMG_0001.jpg": [
 *       { "category": "shirt", "color": "white", "pattern": "plain", "fabric": "linen", "sleeve": "short" },
 *       { "category": "chinos", "color": "beige", "pattern": "plain", "fabric": "cotton", "length": "full" }
 *     ]
 *   }
 * Values must come from src/lib/wardrobe/enums.ts. sleeve/length are optional.
 *
 * Calls Gemini once per photo with the production pipeline's prompt and clean-up, nothing stored.
 * Free tier is ~5 requests/minute, so photos run one at a time with a pause (default 13 s).
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { scoreEval, TARGETS, type TruthItem } from "@/lib/ai/eval-metrics";
import { tagPhoto } from "@/lib/ai/tag-photo";
import { normalizePhoto } from "@/lib/images/crop";
import { itemAttributesSchema } from "@/lib/wardrobe/schemas";

const truthSchema = z.record(
  z.string(),
  z.array(itemAttributesSchema.pick({ category: true, color: true, pattern: true, fabric: true, sleeve: true, length: true })),
);

const pct = (n: number) => `${(n * 100).toFixed(0)}%`.padStart(5);
const mark = (ok: boolean) => (ok ? "PASS" : "FAIL");

async function main() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // fall through; tagPhoto reports missing settings
  }
  const { values } = parseArgs({
    options: { dir: { type: "string", default: "eval" }, delay: { type: "string", default: "13000" } },
  });
  const dir = values.dir!;
  const delayMs = Number(values.delay);

  const truth = truthSchema.parse(JSON.parse(await readFile(join(dir, "truth.json"), "utf8")));
  const names = Object.keys(truth);
  console.log(`Evaluating ${names.length} photos from ${dir}/photos with ${process.env.GEMINI_TEXT_MODEL}\n`);

  const results: Array<{ truth: TruthItem[]; predicted: TruthItem[] }> = [];
  for (const [i, name] of names.entries()) {
    if (i > 0) await new Promise((r) => setTimeout(r, delayMs));
    const photo = await normalizePhoto(await readFile(join(dir, "photos", name)));
    try {
      const { items } = await tagPhoto(photo.data);
      const predicted = items.map((it) => it.attributes);
      results.push({ truth: truth[name], predicted });
      console.log(`${name}: ${truth[name].length} real, ${predicted.length} found`);
    } catch (err) {
      console.log(`${name}: FAILED (${err instanceof Error ? err.message : err}); counted as nothing found`);
      results.push({ truth: truth[name], predicted: [] });
    }
  }

  const r = scoreEval(results);
  console.log(`\nItems: ${r.truthItems} real, ${r.predictedItems} found, ${r.matched} matched`);
  console.log(`Recall     ${pct(r.recall)}  target ${pct(TARGETS.recall)}  ${mark(r.passes.recall)}`);
  console.log(`Precision  ${pct(r.precision)}`);
  for (const [field, a] of Object.entries(r.fieldAccuracy)) {
    if (a.total === 0) continue;
    const target = TARGETS[field as keyof typeof TARGETS];
    const verdict = target === undefined ? "" : `  target ${pct(target)}  ${mark(r.passes[field as keyof typeof r.passes])}`;
    console.log(`${field.padEnd(10)} ${pct(a.accuracy)}  (${a.correct}/${a.total})${verdict}`);
  }
  process.exitCode = Object.values(r.passes).every(Boolean) ? 0 : 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
