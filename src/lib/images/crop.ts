import "server-only";
import sharp from "sharp";
import type { Box } from "@/lib/wardrobe/schemas";
import { boxToPixelRect } from "./crop-math";

export const IMAGE_SIZE = 800; // long edge of the stored item image
export const THUMB_SIZE = 300; // long edge of the grid thumbnail

export type NormalizedPhoto = { data: Buffer; width: number; height: number };

/**
 * Apply EXIF orientation once and re-encode as JPEG, so the AI, the stored original and
 * every crop refer to the same upright pixels. Throws on unreadable input.
 */
export async function normalizePhoto(input: Buffer): Promise<NormalizedPhoto> {
  const { data, info } = await sharp(input).rotate().jpeg({ quality: 90 }).toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** Crop one garment (or keep the whole photo when `box` is null) into the stored webp pair. */
export async function cropGarment(photo: NormalizedPhoto, box: Box | null): Promise<{ image: Buffer; thumb: Buffer }> {
  const source = box
    ? await sharp(photo.data).extract(boxToPixelRect(box, photo.width, photo.height)).toBuffer()
    : photo.data;

  const resize = (size: number, quality: number) =>
    sharp(source).resize(size, size, { fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer();

  const [image, thumb] = await Promise.all([resize(IMAGE_SIZE, 82), resize(THUMB_SIZE, 75)]);
  return { image, thumb };
}
