import "server-only";
import { MongoServerError, type Collection } from "mongodb";
import { getDb } from "./client";

export const DAILY_LIMITS = { photos: 100, suggestions: 100, imageGens: 5 } as const;
export type UsageKind = keyof typeof DAILY_LIMITS;

type UsageDoc = { userId: string; day: string } & Partial<Record<UsageKind, number>>;

let indexReady: Promise<unknown> | undefined;

async function collection(): Promise<Collection<UsageDoc>> {
  const col = (await getDb()).collection<UsageDoc>("usage");
  indexReady ??= col.createIndex({ userId: 1, day: 1 }, { unique: true }).catch((err) => {
    indexReady = undefined;
    throw err;
  });
  await indexReady;
  return col;
}

/** UTC calendar day, e.g. "2026-12-12". Caps reset at 00:00 UTC (05:30 in Sri Lanka). */
export function usageDay(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Atomically use one unit of today's allowance. Returns false when the cap is reached.
 * The filter only matches while under the cap; at the cap the upsert collides with the
 * unique { userId, day } index, which means "no allowance left".
 */
export async function consumeQuota(userId: string, kind: UsageKind, now = new Date()): Promise<boolean> {
  const col = await collection();
  const filter = {
    userId,
    day: usageDay(now),
    $or: [{ [kind]: { $exists: false } }, { [kind]: { $lt: DAILY_LIMITS[kind] } }],
  };
  // Two attempts: a duplicate key on the first can also mean a parallel request created today's doc.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await col.updateOne(filter, { $inc: { [kind]: 1 } }, { upsert: true });
      return true;
    } catch (err) {
      if (!(err instanceof MongoServerError && err.code === 11000)) throw err;
    }
  }
  return false;
}

/** Give back a unit, e.g. when the AI provider failed and the user got nothing for it. */
export async function refundQuota(userId: string, kind: UsageKind, now = new Date()): Promise<void> {
  const col = await collection();
  await col.updateOne({ userId, day: usageDay(now), [kind]: { $gt: 0 } }, { $inc: { [kind]: -1 } });
}
