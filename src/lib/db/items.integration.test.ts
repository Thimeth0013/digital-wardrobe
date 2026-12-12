import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { getMongoClient } from "./client";
import { confirmItems, deleteItem, getItem, insertItems, listItems, updateItem, type NewItem } from "./items";

const userId = `itest${randomBytes(6).toString("hex")}`;
const otherUserId = `itest${randomBytes(6).toString("hex")}`;

const draft = (over: Partial<NewItem> = {}): NewItem => ({
  status: "draft",
  category: "shirt",
  color: "white",
  pattern: "plain",
  fabric: "linen",
  sleeve: "short",
  occasions: ["casual"],
  ai: { model: "test", confidence: "high", edited: false },
  ...over,
});

afterAll(async () => {
  for (const uid of [userId, otherUserId]) {
    for (const item of await listItems(uid)) await deleteItem(uid, item.id);
  }
  await (await getMongoClient()).close();
});

describe("items repository (live MongoDB)", () => {
  it("inserts finalized drafts scoped to the user", async () => {
    const [shirt, jeans] = await insertItems(userId, [
      draft(),
      draft({ category: "jeans", fabric: "denim", sleeve: undefined, length: "full" }),
    ]);
    expect(shirt).toMatchObject({ userId, ownerId: userId, group: "top", warmth: 1, breathability: 5 });
    expect(shirt.compactLine).toBe("T:shirt/white/plain/linen/short/b5");
    expect(jeans).toMatchObject({ group: "bottom", warmth: 4 });

    expect(await listItems(userId, { status: "draft" })).toHaveLength(2);
    expect(await listItems(userId, { group: "bottom" })).toHaveLength(1);
    expect(await listItems(otherUserId)).toHaveLength(0);
    expect(await getItem(otherUserId, shirt.id)).toBeNull();
  });

  it("re-finalizes on update, clears with null, and marks AI items edited", async () => {
    const [item] = await listItems(userId, { group: "top" });
    const updated = await updateItem(userId, item.id, { fabric: "wool", sleeve: "long" });
    expect(updated).toMatchObject({ warmth: 5, breathability: 2, ai: { edited: true } });
    expect(updated?.compactLine).toBe("T:shirt/white/plain/wool/long/b2");

    // cotton 2 + long sleeve 1 = 3; clearing the sleeve drops it to 2.
    expect((await updateItem(userId, item.id, { fabric: "cotton" }))?.warmth).toBe(3);
    const cleared = await updateItem(userId, item.id, { sleeve: null });
    expect(cleared).not.toHaveProperty("sleeve");
    expect(cleared?.warmth).toBe(2);
    expect((await getItem(userId, item.id))?.sleeve).toBeUndefined();

    expect(await updateItem(otherUserId, item.id, { color: "red" })).toBeNull();
  });

  it("leaves ai.edited false when only the status changes", async () => {
    const [fresh] = await insertItems(userId, [draft({ status: "active" })]);
    const moved = await updateItem(userId, fresh.id, { status: "laundry" });
    expect(moved).toMatchObject({ status: "laundry", ai: { edited: false } });
  });

  it("bulk-confirms only the user's drafts", async () => {
    const drafts = await listItems(userId, { status: "draft" });
    expect(await confirmItems(otherUserId, drafts.map((d) => d.id))).toBe(0);
    expect(await confirmItems(userId, [...drafts.map((d) => d.id), "not-an-id"])).toBe(drafts.length);
    expect(await listItems(userId, { status: "draft" })).toHaveLength(0);
  });

  it("deletes only the user's own item and returns it", async () => {
    const [item] = await listItems(userId);
    expect(await deleteItem(otherUserId, item.id)).toBeNull();
    expect((await deleteItem(userId, item.id))?.id).toBe(item.id);
    expect(await getItem(userId, item.id)).toBeNull();
  });
});

describe("items repository exact colours (live MongoDB)", () => {
  it("stores colorHex, derives color, and a named-colour pick with colorHex: null clears it", async () => {
    const [item] = await insertItems(userId, [draft({ colorHex: "#000080" })]);
    expect(item).toMatchObject({ color: "navy", colorHex: "#000080" });
    const named = await updateItem(userId, item.id, { color: "red", colorHex: null });
    expect(named?.color).toBe("red");
    expect(named).not.toHaveProperty("colorHex");
    await deleteItem(userId, item.id);
  });
});
