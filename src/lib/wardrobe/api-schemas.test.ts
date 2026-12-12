import { describe, expect, it } from "vitest";
import { confirmItemsSchema, itemPatchSchema, listItemsQuerySchema } from "./api-schemas";

describe("listItemsQuerySchema", () => {
  it("splits a comma-separated status list", () => {
    expect(listItemsQuerySchema.parse({ status: "active,laundry", group: "top" })).toEqual({
      status: ["active", "laundry"],
      group: "top",
    });
  });

  it("rejects unknown statuses and groups", () => {
    expect(listItemsQuerySchema.safeParse({ status: "active,gone" }).success).toBe(false);
    expect(listItemsQuerySchema.safeParse({ group: "shoes" }).success).toBe(false);
  });
});

describe("itemPatchSchema", () => {
  it("accepts field edits, null clears, status changes and useWholePhoto", () => {
    expect(itemPatchSchema.safeParse({ fabric: "linen", sleeve: null }).success).toBe(true);
    expect(itemPatchSchema.safeParse({ status: "active" }).success).toBe(true);
    expect(itemPatchSchema.safeParse({ useWholePhoto: true }).success).toBe(true);
  });

  it("rejects empty patches, unknown keys and client-set derived fields", () => {
    expect(itemPatchSchema.safeParse({}).success).toBe(false);
    expect(itemPatchSchema.safeParse({ warmth: 5 }).success).toBe(false);
    expect(itemPatchSchema.safeParse({ userId: "someone-else" }).success).toBe(false);
    expect(itemPatchSchema.safeParse({ useWholePhoto: false }).success).toBe(false);
  });

  it("requires at least one unique occasion", () => {
    expect(itemPatchSchema.safeParse({ occasions: [] }).success).toBe(false);
    expect(itemPatchSchema.safeParse({ occasions: ["work", "work"] }).success).toBe(false);
  });
});

describe("confirmItemsSchema", () => {
  it("needs at least one id", () => {
    expect(confirmItemsSchema.safeParse({ ids: [] }).success).toBe(false);
    expect(confirmItemsSchema.safeParse({ ids: ["a"] }).success).toBe(true);
  });
});

describe("itemPatchSchema colorHex", () => {
  it("accepts a hex or null, rejects anything else", () => {
    expect(itemPatchSchema.safeParse({ colorHex: "#1a2B3c" }).success).toBe(true);
    expect(itemPatchSchema.safeParse({ colorHex: null }).success).toBe(true);
    expect(itemPatchSchema.safeParse({ colorHex: "navy" }).success).toBe(false);
    expect(itemPatchSchema.safeParse({ colorHex: "#fff" }).success).toBe(false);
  });
});
