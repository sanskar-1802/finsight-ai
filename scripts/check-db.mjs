// Checks the MongoDB connection in .env.local: connects, pings, and lists collections.
// Run: npm run db:check
import { readFileSync } from "node:fs";
import mongoose from "mongoose";

function readEnv() {
  try {
    const text = readFileSync(".env.local", "utf8");
    const line = text.split(/\r?\n/).find((l) => l.trim().startsWith("MONGODB_URI="));
    return line ? line.slice(line.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "") : "";
  } catch {
    return "";
  }
}

const uri = process.env.MONGODB_URI || readEnv();
if (!uri) {
  console.error("MONGODB_URI is not set in .env.local.");
  process.exit(1);
}
const redacted = uri.replace(/\/\/([^:/@]+):([^@]+)@/, "//$1:****@");
console.log(`Connecting to ${redacted}`);

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  const db = mongoose.connection.db;
  await db.admin().command({ ping: 1 });
  const cols = (await db.listCollections().toArray()).map((c) => c.name).sort();
  console.log(`Connected. Database: "${db.databaseName}".`);
  console.log(cols.length ? `Collections: ${cols.join(", ")}` : "No collections yet. They are created on first sign-up.");
  if (db.databaseName === "test") {
    console.log('Note: no database name in the URI, so "test" is used. Add /finsight before the "?" to name it.');
  }
  await mongoose.disconnect();
} catch (error) {
  const msg = String(error?.message ?? error);
  console.error(`Connection failed: ${msg}`);
  if (/auth|bad auth|Authentication failed/i.test(msg)) console.error("Hint: check the database user's name and password (URL-encode special characters).");
  else if (/ENOTFOUND|querySrv|ECONNREFUSED|timed out|Server selection/i.test(msg)) console.error("Hint: add your IP under Atlas > Network Access, and check the cluster host name.");
  process.exit(1);
}
