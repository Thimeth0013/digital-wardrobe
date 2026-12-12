import "server-only";
import { ObjectId, type Collection } from "mongodb";
import type { PlannedOutfit } from "@/lib/outfits/plan";
import type { DaySettings } from "@/lib/outfits/types";
import { getDb } from "./client";

export type PlanOutfit = PlannedOutfit & { wornAt?: Date };
export type PlanDay = { settings: DaySettings; relaxed: boolean; outfits: PlanOutfit[]; /** keys swapped away */ skipped: string[] };
export type Plan = {
  id: string;
  userId: string;
  place?: string;
  /** The person's free-text ideas, passed to the AI. */
  wishes?: string;
  days: PlanDay[];
  /** False when the AI was unavailable and every pick came from scoring alone. */
  aiUsed: boolean;
  createdAt: Date;
};
type PlanDoc = Omit<Plan, "id"> & { _id: ObjectId };

let indexReady: Promise<unknown> | undefined;
async function collection(): Promise<Collection<PlanDoc>> {
  const col = (await getDb()).collection<PlanDoc>("outfitPlans");
  indexReady ??= col.createIndex({ userId: 1, createdAt: -1 }).catch((err) => {
    indexReady = undefined;
    throw err;
  });
  await indexReady;
  return col;
}

const toPlan = ({ _id, ...rest }: PlanDoc): Plan => ({ id: _id.toHexString(), ...rest });
const toObjectId = (id: string) => (/^[0-9a-f]{24}$/i.test(id) ? new ObjectId(id) : null);

export async function insertPlan(userId: string, plan: Omit<Plan, "id" | "userId" | "createdAt">): Promise<Plan> {
  const doc: PlanDoc = { _id: new ObjectId(), userId, createdAt: new Date(), ...plan };
  await (await collection()).insertOne(doc);
  return toPlan(doc);
}

export async function listPlans(userId: string, limit = 10): Promise<Plan[]> {
  const docs = await (await collection()).find({ userId }).sort({ createdAt: -1 }).limit(limit).toArray();
  return docs.map(toPlan);
}

export async function getPlan(userId: string, id: string): Promise<Plan | null> {
  const _id = toObjectId(id);
  if (!_id) return null;
  const doc = await (await collection()).findOne({ _id, userId });
  return doc ? toPlan(doc) : null;
}

/** Replace one day's outfits (after a swap or marking worn). */
export async function saveDay(userId: string, id: string, dayIndex: number, day: PlanDay): Promise<Plan | null> {
  const _id = toObjectId(id);
  if (!_id) return null;
  const doc = await (await collection()).findOneAndUpdate(
    { _id, userId },
    { $set: { [`days.${dayIndex}`]: day } },
    { returnDocument: "after" },
  );
  return doc ? toPlan(doc) : null;
}

export async function deletePlan(userId: string, id: string): Promise<boolean> {
  const _id = toObjectId(id);
  if (!_id) return false;
  return (await (await collection()).deleteOne({ _id, userId })).deletedCount === 1;
}
