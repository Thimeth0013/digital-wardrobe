import { NextResponse, connection } from "next/server";
import { apiError } from "@/lib/api/errors";
import { getDb } from "@/lib/db/client";

export async function GET() {
  // Always run per request; never prerender a DB ping at build time.
  await connection();
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return NextResponse.json({ ok: true, db: db.databaseName });
  } catch (err) {
    console.error("health: database ping failed", err);
    return apiError("db_unavailable", "We can't reach the wardrobe database right now.", 503);
  }
}
