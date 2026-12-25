import "server-only";
import { MongoClient, type Db } from "mongodb";

const cache = globalThis as unknown as { mongo?: Promise<MongoClient> };

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  // Reused across requests and hot reloads; a failed attempt is dropped so the next request retries.
  cache.mongo ??= new MongoClient(uri, { serverSelectionTimeoutMS: 6000 }).connect().catch((error) => {
    cache.mongo = undefined;
    throw error;
  });
  return (await cache.mongo).db("moneyflow");
}
