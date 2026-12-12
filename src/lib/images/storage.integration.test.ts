import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { deleteImage, publicIdFromUrl, putImage } from "./storage";

describe("Cloudinary storage (live)", () => {
  it("uploads a webp, serves it at its URL, then deletes it", async () => {
    const userId = `itest${randomBytes(6).toString("hex")}`;
    const webp = await sharp({ create: { width: 64, height: 64, channels: 3, background: "#3366ff" } })
      .webp()
      .toBuffer();

    const { url, publicId } = await putImage(userId, webp);
    try {
      expect(publicId).toMatch(new RegExp(`^u/${userId}/[0-9a-f-]{36}$`));
      expect(publicIdFromUrl(url)).toBe(publicId);

      const res = await fetch(url);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("image/webp");
    } finally {
      await deleteImage(userId, url);
    }
  });
});
