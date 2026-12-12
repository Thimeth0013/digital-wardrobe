import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { getMongoClient } from "@/lib/db/client";
import { deleteItem, listItems } from "@/lib/db/items";
import { deleteImage } from "@/lib/images/storage";
import { drawEmptyTable, drawFlatLay } from "./__fixtures__/flat-lay";
import { ingestPhoto } from "./ingest-photo";

// Each test is one real Gemini call. The free tier allows only ~20 a day, so these run only on request:
//   RUN_AI_TESTS=1 npm run test:integration
const runAi = Boolean(process.env.RUN_AI_TESTS);
const userId = `itest${randomBytes(6).toString("hex")}`;

afterAll(async () => {
  const items = await listItems(userId);
  const urls = new Set(items.flatMap((i) => [i.imageUrl, i.thumbUrl, i.sourcePhotoUrl].filter(Boolean) as string[]));
  await Promise.allSettled([...urls].map((url) => deleteImage(userId, url)));
  for (const item of items) await deleteItem(userId, item.id);
  await (await getMongoClient()).close();
});

describe.skipIf(!runAi)("ingestPhoto (live Gemini + Cloudinary + MongoDB)", () => {
  it("turns a three-garment flat-lay into three cropped drafts, top to bottom", async () => {
    const result = await ingestPhoto(userId, await drawFlatLay());
    expect(result.emptyReason).toBeUndefined();
    expect(result.items).toHaveLength(3);

    const [first, second, third] = result.items;
    expect(first).toMatchObject({ category: "tshirt", color: "red", group: "top" });
    expect(["top", "outer"]).toContain(second.group); // cardigan
    expect(third.group).toBe("bottom"); // jeans

    for (const item of result.items) {
      expect(item).toMatchObject({ status: "draft", userId, sourcePhotoUrl: result.sourcePhotoUrl });
      expect(item.sourceBox).toBeDefined();
      expect(item.ai?.edited).toBe(false);
      expect((await fetch(item.thumbUrl!)).status).toBe(200);
    }
    expect(await listItems(userId, { status: "draft" })).toHaveLength(3);
  }, 90_000);

  it("returns an empty list and stores nothing for a photo with no garments", async () => {
    const before = (await listItems(userId)).length;
    const result = await ingestPhoto(userId, await drawEmptyTable());
    expect(result).toEqual({ items: [], emptyReason: "none_found" });
    expect(await listItems(userId)).toHaveLength(before);
  }, 90_000);
});

describe("ingestPhoto input handling", () => {
  it("rejects bytes that aren't an image with a friendly 422", async () => {
    await expect(ingestPhoto(userId, Buffer.from("not an image"))).rejects.toMatchObject({
      code: "unreadable_photo",
      status: 422,
    });
  });
});
