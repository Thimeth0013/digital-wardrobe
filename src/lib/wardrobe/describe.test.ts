import { describe, expect, it } from "vitest";
import { itemName } from "./describe";

describe("itemName", () => {
  it("builds a readable name from the tags", () => {
    expect(itemName({ category: "tshirt", color: "red", pattern: "plain", fabric: "cotton" })).toBe("Red cotton t-shirt");
    expect(itemName({ category: "shirt", color: "navy", pattern: "striped", fabric: "linen" })).toBe(
      "Striped navy linen shirt",
    );
    expect(itemName({ category: "trousers", color: "lightblue", pattern: "graphic", fabric: "denim" })).toBe(
      "Printed light blue denim trousers",
    );
  });

  it("leaves out unhelpful fabrics and plain-ish patterns", () => {
    expect(itemName({ category: "dress", color: "multi", pattern: "textured", fabric: "unknown" })).toBe(
      "Multicoloured dress",
    );
    expect(itemName({ category: "saree", color: "green", pattern: "other", fabric: "blend" })).toBe("Green saree");
  });
});

describe("itemDetail", () => {
  it("describes the cut and occasions in plain words", async () => {
    const { itemDetail } = await import("./describe");
    expect(itemDetail({ sleeve: "short", occasions: ["casual", "work", "party"] })).toBe(
      "Short sleeves, for casual, work and party",
    );
    expect(itemDetail({ length: "full", occasions: ["formal"] })).toBe("Full length, for formal");
    expect(itemDetail({ occasions: ["festive"] })).toBe("For festive");
  });
});

describe("shade names", () => {
  it("uses the picked shade's name, falling back to the named colour", async () => {
    const { itemName, colorLabel } = await import("./describe");
    expect(itemName({ category: "shirt", color: "red", colorHex: "#a5432f", pattern: "plain", fabric: "linen" })).toBe(
      "Brick linen shirt",
    );
    expect(colorLabel({ color: "navy", colorHex: "#123456" })).toBe("Navy"); // not a palette shade
    expect(colorLabel({ color: "olive" })).toBe("Olive");
  });
});

describe("mixed colour names", () => {
  it("joins the shades", async () => {
    const { itemName } = await import("./describe");
    const base = { category: "shirt", color: "navy", colorHex: "#1e2a4a", pattern: "striped", fabric: "cotton" } as const;
    expect(itemName({ ...base, accentHexes: ["#ffffff"] })).toBe("Striped navy & white cotton shirt");
    expect(itemName({ ...base, accentHexes: ["#ffffff", "#a5432f"] })).toBe("Striped navy, white & brick cotton shirt");
  });
});
