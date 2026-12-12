import "server-only";
import { ApiError } from "@/lib/api/errors";
import { AiQuotaError } from "@/lib/ai/gemini";
import { tagPhoto } from "@/lib/ai/tag-photo";
import { insertItems, type NewItem } from "@/lib/db/items";
import { cropGarment, normalizePhoto, type NormalizedPhoto } from "@/lib/images/crop";
import { deleteImage, putImage } from "@/lib/images/storage";
import type { WardrobeItem } from "@/lib/wardrobe/schemas";

/**
 * Why the list is empty, so the UI can say something useful next to "Add manually" / "Try again".
 * - none_found: the AI saw no garments
 * - ai_busy: the AI call failed twice
 * - ai_quota: the AI provider's free daily limit is used up
 */
export type EmptyReason = "none_found" | "ai_busy" | "ai_quota";

export type IngestResult =
  | { items: WardrobeItem[]; sourcePhotoUrl: string; emptyReason?: undefined }
  | { items: []; sourcePhotoUrl?: undefined; emptyReason: EmptyReason };

/**
 * The whole upload flow for one photo (spec 5.1): normalise, tag once, crop each garment,
 * store original + crops, insert drafts. Nothing is stored when no garments come back.
 */
export async function ingestPhoto(userId: string, upload: Buffer): Promise<IngestResult> {
  let photo: NormalizedPhoto;
  try {
    photo = await normalizePhoto(upload);
  } catch {
    throw new ApiError("unreadable_photo", "We couldn't open that photo. Please try a different one.", 422);
  }

  let tagged: Awaited<ReturnType<typeof tagPhoto>>;
  try {
    tagged = await tagPhoto(photo.data);
  } catch (err) {
    console.error("tagging failed", err instanceof Error ? err.message : err);
    return { items: [], emptyReason: err instanceof AiQuotaError ? "ai_quota" : "ai_busy" };
  }
  if (tagged.items.length === 0) return { items: [], emptyReason: "none_found" };

  const uploaded: string[] = [];
  const put = async (data: Buffer) => {
    const { url } = await putImage(userId, data);
    uploaded.push(url);
    return url;
  };

  try {
    const [sourcePhotoUrl, crops] = await Promise.all([
      put(photo.data),
      Promise.all(
        tagged.items.map(async (item) => {
          const { image, thumb } = await cropGarment(photo, item.box);
          const [imageUrl, thumbUrl] = await Promise.all([put(image), put(thumb)]);
          return { imageUrl, thumbUrl };
        }),
      ),
    ]);

    const drafts: NewItem[] = tagged.items.map((item, i) => ({
      ...item.attributes,
      status: "draft",
      imageUrl: crops[i].imageUrl,
      thumbUrl: crops[i].thumbUrl,
      sourcePhotoUrl,
      ...(item.box ? { sourceBox: item.box } : {}),
      ai: { model: tagged.model, confidence: item.confidence, edited: false },
    }));
    return { items: await insertItems(userId, drafts), sourcePhotoUrl };
  } catch (err) {
    // Don't leave orphaned images behind when storing fails part-way.
    await Promise.allSettled(uploaded.map((url) => deleteImage(userId, url)));
    throw err;
  }
}
