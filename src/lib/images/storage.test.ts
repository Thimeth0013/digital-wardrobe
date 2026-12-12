import { describe, expect, it } from "vitest";
import { deleteImage, publicIdFromUrl } from "./storage";

describe("publicIdFromUrl", () => {
  it("extracts the id from a versioned delivery URL", () => {
    expect(
      publicIdFromUrl(
        "https://res.cloudinary.com/demo/image/upload/v1712345678/u/65f0a1b2c3d4e5f601234567/1f0e2d3c-aaaa-bbbb-cccc-1234567890ab.webp",
      ),
    ).toBe("u/65f0a1b2c3d4e5f601234567/1f0e2d3c-aaaa-bbbb-cccc-1234567890ab");
  });

  it("handles URLs without a version or extension", () => {
    expect(publicIdFromUrl("https://res.cloudinary.com/demo/image/upload/u/abc/xyz")).toBe("u/abc/xyz");
  });

  it("returns null for anything outside our u/ prefix", () => {
    expect(publicIdFromUrl("https://res.cloudinary.com/demo/image/upload/v1/samples/cat.jpg")).toBeNull();
    expect(publicIdFromUrl("https://example.com/u/abc/xyz.webp")).toBeNull();
  });
});

describe("deleteImage", () => {
  it("refuses to delete another user's image", async () => {
    await expect(
      deleteImage("me", "https://res.cloudinary.com/demo/image/upload/v1/u/someone-else/img.webp"),
    ).rejects.toThrow(/outside the user's folder/);
  });

  it("rejects unsafe user ids", async () => {
    await expect(
      deleteImage("../x", "https://res.cloudinary.com/demo/image/upload/v1/u/x/img.webp"),
    ).rejects.toThrow(/Invalid userId/);
  });
});
