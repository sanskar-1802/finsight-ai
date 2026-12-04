import mongoose from "mongoose";
import { env } from "@/lib/env";

/**
 * One Mongoose connection per server instance, reused across serverless
 * invocations and dev-server reloads.
 */
const g = globalThis as unknown as {
  __mongoose?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
};

export async function connectDb(): Promise<typeof mongoose> {
  if (!env.mongoUri) throw new Error("MONGODB_URI is not set");
  g.__mongoose ??= { conn: null, promise: null };
  const cache = g.__mongoose;
  if (cache.conn) return cache.conn;
  cache.promise ??= mongoose.connect(env.mongoUri, {
    bufferCommands: false,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 8000,
  });
  try {
    cache.conn = await cache.promise;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
  return cache.conn;
}
