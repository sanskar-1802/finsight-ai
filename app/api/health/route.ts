import { connectDb } from "@/lib/db";
import { features } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Public status check: is the database reachable? Reveals no data or configuration values. */
export async function GET() {
  if (!features.database) return Response.json({ status: "ok", database: "in-memory" });
  try {
    const conn = await connectDb();
    await conn.connection.db?.admin().command({ ping: 1 });
    return Response.json({ status: "ok", database: "connected" });
  } catch {
    return Response.json({ status: "degraded", database: "unreachable" }, { status: 503 });
  }
}
