import "server-only";
import sharp from "sharp";
import type { Box } from "@/lib/wardrobe/schemas";

export const MIN_BOX_AREA = 0.02; // boxes under 2% of the photo are dropped
export const CROP_PADDING = 0.04; // padding on each side, as a fraction of the box size
export const IMAGE_SIZE = 800; // long edge of the stored item image
export const THUMB_SIZE = 300; // long edge of the grid thumbnail

/** Fraction of the photo a 0-1000 box covers. */
export function boxAreaFraction(box: Box): number {
  return ((box.ymax - box.ymin) / 1000) * ((box.xmax - box.xmin) / 1000);
}

/** In range, positive size and at least MIN_BOX_AREA of the photo. */
export function isUsableBox(box: Box): boolean {
  const inRange = [box.ymin, box.xmin, box.ymax, box.xmax].every((v) => Number.isFinite(v) && v >= 0 && v <= 1000);
  return inRange && box.ymin < box.ymax && box.xmin < box.xmax && boxAreaFraction(box) >= MIN_BOX_AREA;
}

export type PixelRect = { left: number; top: number; width: number; height: number };

/**
 * Convert a 0-1000 box to a pixel rectangle on a `width` x `height` image, padded and clamped.
 * x comes from xmin/xmax and the image width; y from ymin/ymax and the image height.
 */
export function boxToPixelRect(box: Box, width: number, height: number, padding = CROP_PADDING): PixelRect {
  const x0 = (box.xmin / 1000) * width;
  const x1 = (box.xmax / 1000) * width;
  const y0 = (box.ymin / 1000) * height;
  const y1 = (box.ymax / 1000) * height;
  const padX = (x1 - x0) * padding;
  const padY = (y1 - y0) * padding;

  const left = Math.max(0, Math.floor(x0 - padX));
  const top = Math.max(0, Math.floor(y0 - padY));
  const right = Math.min(width, Math.ceil(x1 + padX));
  const bottom = Math.min(height, Math.ceil(y1 + padY));
  return { left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
}

export type NormalizedPhoto = { data: Buffer; width: number; height: number };

/** Apply EXIF orientation once, so boxes and crops refer to the photo as people see it. */
export async function normalizePhoto(input: Buffer): Promise<NormalizedPhoto> {
  const { data, info } = await sharp(input).rotate().toBuffer({ resolveWithObject: true });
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
