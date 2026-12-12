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
