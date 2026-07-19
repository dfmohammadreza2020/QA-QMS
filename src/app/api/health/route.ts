import { db, initDb, dbMode, isLocalDbUrl } from "@/db";
import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Diagnostics endpoint — open /api/health in a browser to see exactly what
// is wrong in any deployment (includes masked DB host + precise error).
export async function GET() {
  const rawUrl = process.env.DATABASE_URL || "";
  const info: Record<string, unknown> = {
    envSet: Boolean(rawUrl),
  };
  try {
    if (rawUrl) {
      const u = new URL(rawUrl.replace(/^postgres(ql)?:\/\//, "https://"));
      info.dbHost = u.hostname;
      info.dbName = u.pathname.replace(/^\//, "");
      info.local = isLocalDbUrl(rawUrl);
    }
  } catch { /* ignore parse */ }

  try {
    await initDb();
    await db.execute(sql`select 1`);
    const t = await db.execute(
      sql`SELECT count(*)::int AS tables FROM information_schema.tables WHERE table_schema = 'public'`,
    );
    return NextResponse.json({
      ok: true,
      database: "connected",
      engine: dbMode(),
      publicTables: (t.rows?.[0] as { tables?: number })?.tables ?? 0,
      ...info,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      {
        ok: false,
        database: "unreachable",
        reason: message.startsWith("DATABASE_URL is not set") ? "ENV_MISSING" : "CONNECTION_FAILED",
        hint: message,
        ...info,
      },
      { status: 500 },
    );
  }
}
