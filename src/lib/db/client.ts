import "server-only";
import { MongoClient, type Db } from "mongodb";

// One MongoClient per server process. In dev, Next.js hot reload re-evaluates
// modules, so the promise is parked on globalThis to avoid leaking connections.
const globalForMongo = globalThis as typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>;
};

export function getMongoClient(): Promise<MongoClient> {
  if (!globalForMongo._mongoClientPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("MONGODB_URI is not set. Add it to .env.local (see .env.example).");
    }
    globalForMongo._mongoClientPromise = new MongoClient(uri).connect().catch((err) => {
      // Let the next call retry instead of caching a rejected promise forever.
      globalForMongo._mongoClientPromise = undefined;
      throw err;
    });
  }
  return globalForMongo._mongoClientPromise;
}

/** The database named in MONGODB_URI's path. */
export async function getDb(): Promise<Db> {
  return (await getMongoClient()).db();
}
