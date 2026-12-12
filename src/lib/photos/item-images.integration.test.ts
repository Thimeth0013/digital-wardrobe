import { randomBytes } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import sharp from "sharp";
import { afterAll, describe, expect, it } from "vitest";
import { getMongoClient } from "@/lib/db/client";
import { deleteItem, getItem, insertItems, listItems, type NewItem } from "@/lib/db/items";
import { publicIdFromUrl, putImage } from "@/lib/images/storage";
import { deleteItemImages, useWholePhoto } from "./item-images";

const userId = `itest${randomBytes(6).toString("hex")}`;

const png = (w: number, h: number) =>
  sharp({ create: { width: w, height: h, channels: 3, background: "#cc3366" } }).jpeg().toBuffer();

async function draftsFromOnePhoto(): Promise<NewItem[]> {
  const source = await putImage(userId, await png(400, 300));
  const crops = await Promise.all([1, 2, 3, 4].map(async () => (await putImage(userId, await png(50, 50))).url));
  const base = {
    status: "draft" as const,
    category: "tshirt" as const,
    color: "pink" as const,
    pattern: "plain" as const,
    fabric: "cotton" as const,
    occasions: ["casual" as const],
    sourcePhotoUrl: source.url,
    sourceBox: { ymin: 0, xmin: 0, ymax: 500, xmax: 500 },
    ai: { model: "test", confidence: "high" as const, edited: false },
  };
  return [
    { ...base, imageUrl: crops[0], thumbUrl: crops[1] },
    { ...base, imageUrl: crops[2], thumbUrl: crops[3] },
  ];
}

/** Ask Cloudinary itself (Admin API), not the CDN, whether the asset still exists. */
async function exists(url: string): Promise<boolean> {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  try {
    await cloudinary.api.resource(publicIdFromUrl(url)!);
    return true;
  } catch (err) {
    if ((err as { error?: { http_code?: number } }).error?.http_code === 404) return false;
    throw err;
  }
}

afterAll(async () => {
  for (const item of await listItems(userId)) {
    await deleteItem(userId, item.id);
    await deleteItemImages(userId, item);
  }
  await (await getMongoClient()).close();
});

describe("item images (live Cloudinary + MongoDB)", () => {
  it("'Use whole photo' re-crops from the source, drops the box and deletes the old crop", async () => {
    const [item] = await insertItems(userId, await draftsFromOnePhoto());
    const updated = await useWholePhoto(userId, item.id);

    expect(updated.sourceBox).toBeUndefined();
    expect(updated.imageUrl).not.toBe(item.imageUrl);
    const meta = await sharp(Buffer.from(await (await fetch(updated.imageUrl!)).arrayBuffer())).metadata();
    expect([meta.width, meta.height]).toEqual([400, 300]); // whole 400x300 source, not a crop
    expect((await getItem(userId, item.id))?.sourceBox).toBeUndefined();
  });

  it("keeps a shared source photo until its last item is deleted", async () => {
    const [a, b] = await insertItems(userId, await draftsFromOnePhoto());
    const source = a.sourcePhotoUrl!;

    await deleteItem(userId, a.id);
    await deleteItemImages(userId, a);
    expect(await exists(source)).toBe(true); // b still uses it

    await deleteItem(userId, b.id);
    await deleteItemImages(userId, b);
    expect(await exists(source)).toBe(false);
    expect(await exists(b.imageUrl!)).toBe(false);
  });

  it("refuses 'Use whole photo' for another user's item", async () => {
    const [item] = await insertItems(userId, await draftsFromOnePhoto());
    await expect(useWholePhoto(`itest${randomBytes(6).toString("hex")}`, item.id)).rejects.toMatchObject({
      status: 404,
    });
  });
});
