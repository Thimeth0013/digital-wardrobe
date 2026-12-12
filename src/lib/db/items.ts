import "server-only";
import { ObjectId, type Collection, type Filter } from "mongodb";
import type { Category, Color, Group, Length, Occasion, Sleeve, Status } from "@/lib/wardrobe/enums";
import { finalizeItem } from "@/lib/wardrobe/finalize-item";
import { itemAttributesSchema, type ItemAttributes, type WardrobeItem } from "@/lib/wardrobe/schemas";
import { getDb } from "./client";

type ItemDoc = Omit<WardrobeItem, "id"> & { _id: ObjectId };

let indexesReady: Promise<unknown> | undefined;

async function collection(): Promise<Collection<ItemDoc>> {
  const col = (await getDb()).collection<ItemDoc>("wardrobeItems");
  indexesReady ??= col.createIndex({ userId: 1, status: 1, group: 1 }).catch((err) => {
    indexesReady = undefined;
    throw err;
  });
  await indexesReady;
  return col;
}

function toItem({ _id, ...rest }: ItemDoc): WardrobeItem {
  return { id: _id.toHexString(), ...rest };
}

/** Malformed ids simply match nothing. */
function toObjectId(id: string): ObjectId | null {
  return /^[0-9a-f]{24}$/i.test(id) ? new ObjectId(id) : null;
}

const ATTRIBUTE_KEYS = [
  "category",
  "color",
  "colorHex",
  "accentHexes",
  "secondaryColor",
  "pattern",
  "fabric",
  "sleeve",
  "length",
  "occasions",
] as const satisfies readonly (keyof ItemAttributes)[];

function pickAttributes(doc: Partial<ItemAttributes>): Partial<ItemAttributes> {
  const out: Record<string, unknown> = {};
  for (const key of ATTRIBUTE_KEYS) if (doc[key] !== undefined) out[key] = doc[key];
  return out as Partial<ItemAttributes>;
}

export type NewItem = ItemAttributes &
  Pick<WardrobeItem, "imageUrl" | "thumbUrl" | "sourcePhotoUrl" | "sourceBox" | "ai"> & {
    status: Extract<Status, "draft" | "active">;
  };

export async function insertItems(userId: string, items: NewItem[]): Promise<WardrobeItem[]> {
  if (items.length === 0) return [];
  const now = new Date();
  const docs: ItemDoc[] = items.map((item) => ({
    ...finalizeItem({ ...item, ...itemAttributesSchema.parse(pickAttributes(item)) }),
    _id: new ObjectId(),
    userId,
    ownerId: userId,
    createdAt: now,
    updatedAt: now,
  }));
  await (await collection()).insertMany(docs);
  return docs.map(toItem);
}

export type ItemFilters = {
  status?: Status | Status[];
  group?: Group;
  category?: Category;
  color?: Color;
  occasion?: Occasion;
};

export async function listItems(userId: string, filters: ItemFilters = {}): Promise<WardrobeItem[]> {
  const query: Filter<ItemDoc> = { userId };
  if (filters.status) query.status = Array.isArray(filters.status) ? { $in: filters.status } : filters.status;
  if (filters.group) query.group = filters.group;
  if (filters.category) query.category = filters.category;
  if (filters.color) query.color = filters.color;
  if (filters.occasion) query.occasions = filters.occasion;
  // _id breaks ties between items cut from the same photo (same createdAt), keeping photo order.
  const docs = await (await collection()).find(query).sort({ createdAt: -1, _id: -1 }).toArray();
  return docs.map(toItem);
}

export async function getItem(userId: string, id: string): Promise<WardrobeItem | null> {
  const _id = toObjectId(id);
  if (!_id) return null;
  const doc = await (await collection()).findOne({ _id, userId });
  return doc ? toItem(doc) : null;
}

/** `null` clears an optional attribute. */
export type ItemPatch = Partial<
  Omit<ItemAttributes, "colorHex" | "accentHexes" | "secondaryColor" | "sleeve" | "length">
> & {
  colorHex?: string | null;
  accentHexes?: string[] | null;
  secondaryColor?: Color | null;
  sleeve?: Sleeve | null;
  length?: Length | null;
  status?: Status;
};

/** Apply a patch, re-run finalizeItem, and flag AI items as edited when their tags change. */
export async function updateItem(userId: string, id: string, patch: ItemPatch): Promise<WardrobeItem | null> {
  const _id = toObjectId(id);
  if (!_id) return null;
  const col = await collection();
  const current = await col.findOne({ _id, userId });
  if (!current) return null;

  const merged: Record<string, unknown> = { ...pickAttributes(current) };
  for (const key of ATTRIBUTE_KEYS) {
    if (!(key in patch)) continue;
    const value = patch[key];
    if (value === null || value === undefined) delete merged[key];
    else merged[key] = value;
  }
  const finalized = finalizeItem(itemAttributesSchema.parse(merged));

  const tagsChanged = ATTRIBUTE_KEYS.some(
    (key) => JSON.stringify(current[key] ?? null) !== JSON.stringify(finalized[key] ?? null),
  );

  // Rebuild from non-attribute fields so cleared attributes don't linger.
  const rest = { ...current };
  for (const key of ATTRIBUTE_KEYS) delete rest[key];
  const next: ItemDoc = {
    ...rest,
    ...finalized,
    status: patch.status ?? current.status,
    ai: current.ai && tagsChanged ? { ...current.ai, edited: true } : current.ai,
    updatedAt: new Date(),
  };
  if (next.ai === undefined) delete next.ai;

  await col.replaceOne({ _id, userId }, next);
  return toItem(next);
}

/** Bulk confirm drafts. Ids that aren't the user's drafts are ignored. Returns how many changed. */
export async function confirmItems(userId: string, ids: string[]): Promise<number> {
  const objectIds = ids.map(toObjectId).filter((id): id is ObjectId => id !== null);
  if (objectIds.length === 0) return 0;
  const res = await (await collection()).updateMany(
    { _id: { $in: objectIds }, userId, status: "draft" },
    { $set: { status: "active", updatedAt: new Date() } },
  );
  return res.modifiedCount;
}

/** Delete and return the item, so the caller can remove its images from storage. */
export async function deleteItem(userId: string, id: string): Promise<WardrobeItem | null> {
  const _id = toObjectId(id);
  if (!_id) return null;
  const doc = await (await collection()).findOneAndDelete({ _id, userId });
  return doc ? toItem(doc) : null;
}

/** How many of the user's items still use this source photo (so we know when it can be deleted). */
export async function countItemsWithSourcePhoto(userId: string, sourcePhotoUrl: string): Promise<number> {
  return (await collection()).countDocuments({ userId, sourcePhotoUrl });
}

/** Swap an item's stored images, e.g. after "Use whole photo". `sourceBox: null` removes the box. */
export async function setItemImages(
  userId: string,
  id: string,
  images: { imageUrl: string; thumbUrl: string; sourceBox: null },
): Promise<WardrobeItem | null> {
  const _id = toObjectId(id);
  if (!_id) return null;
  const doc = await (await collection()).findOneAndUpdate(
    { _id, userId },
    {
      $set: { imageUrl: images.imageUrl, thumbUrl: images.thumbUrl, updatedAt: new Date() },
      $unset: { sourceBox: "" },
    },
    { returnDocument: "after" },
  );
  return doc ? toItem(doc) : null;
}

/** Record that these items were worn (feeds the recency penalty in outfit scoring). */
export async function markItemsWorn(userId: string, ids: string[], at = new Date()): Promise<number> {
  const objectIds = ids.map(toObjectId).filter((id): id is ObjectId => id !== null);
  if (objectIds.length === 0) return 0;
  const res = await (await collection()).updateMany({ _id: { $in: objectIds }, userId }, { $set: { lastWornAt: at, updatedAt: at } });
  return res.modifiedCount;
}
