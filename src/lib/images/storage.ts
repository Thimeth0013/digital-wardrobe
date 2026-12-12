import "server-only";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

let configured = false;
function client() {
  if (!configured) {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      throw new Error("Cloudinary credentials are not set. Add CLOUDINARY_* to .env.local (see .env.example).");
    }
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

const SAFE_USER_ID = /^[A-Za-z0-9_-]+$/;

function userPrefix(userId: string) {
  if (!SAFE_USER_ID.test(userId)) throw new Error("Invalid userId for image storage");
  return `u/${userId}/`;
}

export type StoredImage = { url: string; publicId: string };

/**
 * Upload already-processed image bytes as-is (no Cloudinary transformations).
 * Public id is `u/{userId}/{uuid}`: unguessable, but delivery URLs are public.
 */
export async function putImage(userId: string, data: Buffer): Promise<StoredImage> {
  const publicId = `${userPrefix(userId)}${randomUUID()}`;
  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    client()
      .uploader.upload_stream({ public_id: publicId, resource_type: "image", overwrite: false }, (err, res) =>
        err || !res ? reject(err ?? new Error("Cloudinary upload returned no result")) : resolve(res),
      )
      .end(data);
  });
  return { url: result.secure_url, publicId: result.public_id };
}

/**
 * The public id inside one of our delivery URLs, e.g.
 * https://res.cloudinary.com/demo/image/upload/v1712345678/u/abc/1f0e....webp -> u/abc/1f0e...
 */
export function publicIdFromUrl(url: string): string | null {
  const match = /\/image\/upload\/(?:v\d+\/)?(u\/[^?#]+?)(?:\.[a-z0-9]+)?(?:[?#].*)?$/i.exec(url);
  return match ? match[1] : null;
}

/** Delete one of the user's images by URL. Refuses ids outside the user's prefix. Missing images are fine. */
export async function deleteImage(userId: string, url: string): Promise<void> {
  const publicId = publicIdFromUrl(url);
  if (!publicId || !publicId.startsWith(userPrefix(userId))) {
    throw new Error("Refusing to delete an image outside the user's folder");
  }
  await client().uploader.destroy(publicId, { resource_type: "image", invalidate: true });
}
