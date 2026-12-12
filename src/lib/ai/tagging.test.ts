import { describe, expect, it } from "vitest";
import { CATEGORIES, COLORS } from "@/lib/wardrobe/enums";
import { toGeminiSchema } from "./gemini";
import { cleanTaggingResponse, sortByPosition, taggingResponseSchema } from "./tagging";

const item = (box_2d: unknown, over: Record<string, unknown> = {}) => ({
  box_2d,
  category: "tshirt",
  color: "white",
  pattern: "plain",
  fabric: "cotton",
  sleeve: "short",
  occasions: ["casual"],
  confidence: "high",
  ...over,
});

describe("taggingResponseSchema as Gemini JSON schema", () => {
  it("carries the enum lists from enums.ts and no $schema key", () => {
    const json = JSON.stringify(toGeminiSchema(taggingResponseSchema));
    expect(json).not.toContain("$schema");
    for (const value of [...CATEGORIES, ...COLORS]) expect(json).toContain(`"${value}"`);
    expect(json).toContain('"box_2d"');
  });
});

describe("cleanTaggingResponse", () => {
  it("maps box_2d [ymin, xmin, ymax, xmax] to named keys", () => {
    const [out] = cleanTaggingResponse({ items: [item([100, 200, 600, 900])] });
    expect(out.box).toEqual({ ymin: 100, xmin: 200, ymax: 600, xmax: 900 });
    expect(out.confidence).toBe("high");
    expect(out.attributes).toEqual({
      category: "tshirt",
      color: "white",
      pattern: "plain",
      fabric: "cotton",
      sleeve: "short",
      occasions: ["casual"],
    });
  });

  it("drops items under 2% of the photo", () => {
    expect(cleanTaggingResponse({ items: [item([0, 0, 100, 100])] })).toEqual([]);
  });

  it("keeps a well-tagged item with a malformed box, using the whole photo", () => {
    for (const bad of [[600, 100, 100, 500], [0, 0, 1200, 500], [1, 2, 3], "nope", null]) {
      const [out] = cleanTaggingResponse({ items: [item(bad)] });
      expect(out.box).toBeNull();
    }
  });

  it("drops items with values outside the enums, keeps the rest", () => {
    const out = cleanTaggingResponse({
      items: [item([0, 0, 500, 500], { category: "socks" }), item([500, 0, 1000, 500])],
    });
    expect(out).toHaveLength(1);
    expect(out[0].box?.ymin).toBe(500);
  });

  it("de-duplicates occasions and keeps at most 3", () => {
    const [out] = cleanTaggingResponse({
      items: [item([0, 0, 500, 500], { occasions: ["work", "work", "casual", "formal", "party"] })],
    });
    expect(out.attributes.occasions).toEqual(["work", "casual", "formal"]);
  });

  it("returns [] for junk responses", () => {
    expect(cleanTaggingResponse(null)).toEqual([]);
    expect(cleanTaggingResponse({ items: "x" })).toEqual([]);
    expect(cleanTaggingResponse({})).toEqual([]);
  });
});

describe("sortByPosition", () => {
  const at = (name: string, ymin: number, xmin: number, ymax: number, xmax: number) => ({
    name,
    box: { ymin, xmin, ymax, xmax },
  });

  it("orders top to bottom, ignoring the model's order", () => {
    const out = sortByPosition([at("bottom", 600, 300, 950, 700), at("top", 50, 300, 450, 700)]);
    expect(out.map((i) => i.name)).toEqual(["top", "bottom"]);
  });

  it("orders left to right within a row even if centres differ slightly", () => {
    const out = sortByPosition([
      at("right", 100, 600, 500, 950), // centre y 300
      at("left", 140, 50, 500, 400), // centre y 320, same row
      at("below", 600, 50, 950, 400),
    ]);
    expect(out.map((i) => i.name)).toEqual(["left", "right", "below"]);
  });

  it("puts box-less items last", () => {
    const out = sortByPosition([{ name: "whole", box: null }, at("a", 0, 0, 500, 500)]);
    expect(out.map((i) => i.name)).toEqual(["a", "whole"]);
  });
});
