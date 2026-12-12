import "server-only";
import { ApiError } from "@/lib/api/errors";
import { countItemsWithSourcePhoto, getItem, setItemImages } from "@/lib/db/items";
import { cropGarment, normalizePhoto } from "@/lib/images/crop";
import { deleteImage, putImage } from "@/lib/images/storage";
import type { WardrobeItem } from "@/lib/wardrobe/schemas";

/**
 * Remove a deleted item's images. The source photo is shared by every garment cut from it,
 * so it goes only when no remaining item uses it. Failures are logged, not thrown:
 * the item is already gone and a stray image is harmless.
 */
export async function deleteItemImages(userId: string, item: WardrobeItem): Promise<void> {
  const urls = [item.imageUrl, item.thumbUrl].filter((u): u is string => Boolean(u));
  if (item.sourcePhotoUrl && (await countItemsWithSourcePhoto(userId, item.sourcePhotoUrl)) === 0) {
    urls.push(item.sourcePhotoUrl);
  }
  const results = await Promise.allSettled(urls.map((url) => deleteImage(userId, url)));
  for (const r of results) if (r.status === "rejected") console.error("image delete failed", r.reason);
}

/** "Use whole photo": re-crop from the stored source photo without a box. */
export async function useWholePhoto(userId: string, id: string): Promise<WardrobeItem> {
  const item = await getItem(userId, id);
  if (!item) throw new ApiError("not_found", "That item no longer exists.", 404);
  if (!item.sourcePhotoUrl) {
    throw new ApiError("no_source_photo", "This item wasn't added from a photo.", 409);
  }

  const res = await fetch(item.sourcePhotoUrl);
  if (!res.ok) throw new ApiError("source_photo_missing", "We couldn't find the original photo.", 410);
  const { image, thumb } = await cropGarment(await normalizePhoto(Buffer.from(await res.arrayBuffer())), null);
  const [newImage, newThumb] = await Promise.all([putImage(userId, image), putImage(userId, thumb)]);

  const updated = await setItemImages(userId, id, {
    imageUrl: newImage.url,
    thumbUrl: newThumb.url,
    sourceBox: null,
  });
  if (!updated) {
    await Promise.allSettled([deleteImage(userId, newImage.url), deleteImage(userId, newThumb.url)]);
    throw new ApiError("not_found", "That item no longer exists.", 404);
  }
  const old = [item.imageUrl, item.thumbUrl].filter((u): u is string => Boolean(u));
  await Promise.allSettled(old.map((url) => deleteImage(userId, url)));
  return updated;
}
