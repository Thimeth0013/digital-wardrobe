import "server-only";
import { ObjectId, type Collection } from "mongodb";
import type { Occasion } from "@/lib/wardrobe/enums";
import type { Suggestion } from "@/lib/shop/suggestions";
import { getDb } from "./client";

/** A saved "what should I buy?" request and the AI's ideas (owner decision: shopping ideas are saved). */
export type ShopRequest = {
  id: string;
  userId: string;
  /** The pieces they picked from their wardrobe. */
  itemIds: string[];
  occasion?: Occasion;
  wishes?: string;
  suggestions: Suggestion[];
  model: string;
  createdAt: Date;
};
type ShopDoc = Omit<ShopRequest, "id"> & { _id: ObjectId };

let indexReady: Promise<unknown> | undefined;
async function collection(): Promise<Collection<ShopDoc>> {
  const col = (await getDb()).collection<ShopDoc>("shopRequests");
  indexReady ??= col.createIndex({ userId: 1, createdAt: -1 }).catch((err) => {
    indexReady = undefined;
    throw err;
  });
  await indexReady;
  return col;
}

const toRequest = ({ _id, ...rest }: ShopDoc): ShopRequest => ({ id: _id.toHexString(), ...rest });
const toObjectId = (id: string) => (/^[0-9a-f]{24}$/i.test(id) ? new ObjectId(id) : null);

export async function insertShopRequest(userId: string, req: Omit<ShopRequest, "id" | "userId" | "createdAt">): Promise<ShopRequest> {
  const doc: ShopDoc = { _id: new ObjectId(), userId, createdAt: new Date(), ...req };
  await (await collection()).insertOne(doc);
  return toRequest(doc);
}

export async function listShopRequests(userId: string, limit = 20): Promise<ShopRequest[]> {
  const docs = await (await collection()).find({ userId }).sort({ createdAt: -1 }).limit(limit).toArray();
  return docs.map(toRequest);
}

export async function getShopRequest(userId: string, id: string): Promise<ShopRequest | null> {
  const _id = toObjectId(id);
  if (!_id) return null;
  const doc = await (await collection()).findOne({ _id, userId });
  return doc ? toRequest(doc) : null;
}

export async function deleteShopRequest(userId: string, id: string): Promise<boolean> {
  const _id = toObjectId(id);
  if (!_id) return false;
  return (await (await collection()).deleteOne({ _id, userId })).deletedCount === 1;
}
