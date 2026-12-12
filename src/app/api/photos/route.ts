import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { consumeQuota, refundQuota } from "@/lib/db/usage";
import { ingestPhoto } from "@/lib/photos/ingest-photo";
import { requireUserId } from "@/lib/require-user";

export const maxDuration = 60;

// Client compresses to ~1600px JPEG well under this; Vercel rejects bodies over ~4.5 MB anyway.
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Multipart, one compressed photo in field `photo`. Stores, tags, crops; returns draft items. */
export const POST = withApi(async (req: Request) => {
  const userId = await requireUserId();

  const form = await req.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    throw new ApiError("no_photo", "Please choose a photo to upload.", 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError("photo_too_large", "That photo is too big. Please try a smaller one.", 413);
  }
  if (!ACCEPTED_TYPES.has(file.type)) {
    throw new ApiError("unsupported_photo", "Please choose a JPEG, PNG or WebP photo.", 415);
  }

  if (!(await consumeQuota(userId, "photos"))) {
    throw new ApiError("daily_limit", "You've added a lot of photos today. Please try again tomorrow.", 429);
  }

  const result = await ingestPhoto(userId, Buffer.from(await file.arrayBuffer()));
  // The user got nothing out of a failed AI call, so it shouldn't count against today's photos.
  if (result.emptyReason === "ai_busy" || result.emptyReason === "ai_quota") {
    await refundQuota(userId, "photos");
  }
  return NextResponse.json(result);
});
