import { describe, expect, it } from "vitest";
import { nearestColor, tint } from "./colors";
import { COLOR_HEX, COLORS } from "./enums";

describe("nearestColor", () => {
  it("maps every named swatch to itself", () => {
    for (const c of COLORS) if (c !== "multi") expect(nearestColor(COLOR_HEX[c])).toBe(c);
  });

  it("maps real-world shades to the colour people would call them", () => {
    expect(nearestColor("#000080")).toBe("navy"); // classic navy
    expect(nearestColor("#800000")).toBe("red"); // maroon
    expect(nearestColor("#7a2e3b")).toBe("red"); // burgundy
    expect(nearestColor("#36454f")).toBe("grey"); // charcoal
    expect(nearestColor("#5c4033")).toBe("brown"); // dark brown
    expect(nearestColor("#1560bd")).toBe("blue"); // denim blue
    expect(nearestColor("#f5f5dc")).toBe("beige");
    expect(nearestColor("#fefefe")).toBe("white");
    expect(nearestColor("#808000")).toBe("olive");
    expect(nearestColor("#ff69b4")).toBe("pink"); // hot pink
    expect(nearestColor("#e34234")).toBe("red"); // vermilion
  });

  it("never picks multi", () => {
    expect(nearestColor("#a3a3a3")).not.toBe("multi");
  });
});

describe("tint", () => {
  it("lightens towards white", () => {
    expect(tint("#000000", 0.5)).toBe("rgb(128 128 128)");
    expect(tint("#ffffff")).toBe("rgb(255 255 255)");
  });
});
