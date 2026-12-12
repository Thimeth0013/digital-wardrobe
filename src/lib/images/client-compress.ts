import imageCompression from "browser-image-compression";

/** Browser-only: shrink a chosen photo before upload (spec 5.1). */

export const MAX_EDGE = 1600;
const MAX_UPLOAD_MB = 3.5; // keeps each request under Vercel's ~4.5 MB body limit

export class UnsupportedPhotoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedPhotoError";
  }
}

export function isHeic(file: Pick<File, "type" | "name">): boolean {
  return /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

/**
 * Resize to at most 1600px on the long edge as JPEG ~0.8. The browser applies EXIF
 * orientation while drawing, so the result is upright. HEIC is not supported yet;
 * iPhone Safari usually converts to JPEG on pick, so this only catches stragglers.
 */
export async function compressPhoto(file: File): Promise<File> {
  if (isHeic(file)) {
    throw new UnsupportedPhotoError(
      "This photo is in the iPhone HEIC format, which we can't read yet. Please choose a different photo.",
    );
  }
  if (!file.type.startsWith("image/")) {
    throw new UnsupportedPhotoError("That file isn't a photo.");
  }
  return imageCompression(file, {
    maxWidthOrHeight: MAX_EDGE,
    maxSizeMB: MAX_UPLOAD_MB,
    fileType: "image/jpeg",
    initialQuality: 0.8,
    useWebWorker: true,
  });
}
