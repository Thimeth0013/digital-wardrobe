/**
 * Build the tagging eval set from your own reviewed photos, so no hand-labelling is needed.
 *
 *   npm run eval:export -- --email you@gmail.com        # then: npm run eval:tagging
 *
 * For every photo the AI tagged and you then reviewed, the confirmed tags (after your
 * corrections) become the truth. Source photos are downloaded to eval/photos/, and
 * eval/truth.json is merged (entries for these photos are replaced, others kept).
 *
 * Limits: a photo still has drafts waiting for review is skipped; garments the AI missed
 * entirely and you added by hand aren't linked to the photo, so recall can read high.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import type { TruthItem } from "@/lib/ai/eval-metrics";
import { getDb, getMongoClient } from "@/lib/db/client";
import { listItems } from "@/lib/db/items";

async function main() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // getDb reports a missing MONGODB_URI
  }
  const { values } = parseArgs({ options: { email: { type: "string" }, dir: { type: "string", default: "eval" } } });
  if (!values.email) throw new Error("Pass --email with the Google account whose wardrobe to export.");
  const dir = values.dir!;

  const user = await (await getDb()).collection("users").findOne({ email: values.email.toLowerCase() });
  if (!user) throw new Error(`No user with email ${values.email}. Sign in to the app once first.`);
  const items = await listItems(user._id.toHexString());

  const byPhoto = new Map<string, typeof items>();
  for (const item of items) {
    if (!item.ai || !item.sourcePhotoUrl) continue; // only AI-tagged items have a photo to test on
    byPhoto.set(item.sourcePhotoUrl, [...(byPhoto.get(item.sourcePhotoUrl) ?? []), item]);
  }

  await mkdir(join(dir, "photos"), { recursive: true });
  const truthPath = join(dir, "truth.json");
  const truth: Record<string, TruthItem[]> = JSON.parse(await readFile(truthPath, "utf8").catch(() => "{}"));

  let exported = 0;
  let skipped = 0;
  for (const [url, photoItems] of byPhoto) {
    if (photoItems.some((i) => i.status === "draft")) {
      skipped++;
      continue;
    }
    const name = `wardrobe-${createHash("sha1").update(url).digest("hex").slice(0, 12)}.jpg`;
    const res = await fetch(url);
    if (!res.ok) {
      console.log(`skip ${name}: photo download failed (${res.status})`);
      skipped++;
      continue;
    }
    await writeFile(join(dir, "photos", name), Buffer.from(await res.arrayBuffer()));
    truth[name] = photoItems.map(({ category, color, pattern, fabric, sleeve, length }) => ({
      category,
      color,
      pattern,
      fabric,
      ...(sleeve ? { sleeve } : {}),
      ...(length ? { length } : {}),
    }));
    exported++;
  }

  await writeFile(truthPath, JSON.stringify(truth, null, 2) + "\n");
  const edited = items.filter((i) => i.ai?.edited && i.status !== "draft").length;
  console.log(
    `Exported ${exported} photos (${skipped} skipped: drafts pending or download failed) to ${dir}/. ` +
      `${edited} reviewed items had your corrections.`,
  );
  await (await getMongoClient()).close();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
