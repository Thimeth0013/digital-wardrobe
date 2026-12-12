import { describe, expect, it } from "vitest";
import { isHeic } from "./client-compress";

describe("isHeic", () => {
  it("detects HEIC/HEIF by type or extension", () => {
    expect(isHeic({ type: "image/heic", name: "a.jpg" })).toBe(true);
    expect(isHeic({ type: "image/heif", name: "a" })).toBe(true);
    expect(isHeic({ type: "", name: "IMG_0001.HEIC" })).toBe(true);
  });

  it("passes JPEG and PNG", () => {
    expect(isHeic({ type: "image/jpeg", name: "a.jpg" })).toBe(false);
    expect(isHeic({ type: "image/png", name: "heic-notes.png" })).toBe(false);
  });
});
