// ---------------------------------------------------------------------------
// Dual-mode database client
//   • DATABASE_URL set   → real PostgreSQL (factory server / Neon / Supabase…)
//   • DATABASE_URL missing → PGlite embedded engine (zero-config; persists to
//                            ./.pgdata locally, in-memory on read-only hosts)
// The pool/client is created lazily and NEVER at import time, so `next build`
// works with no environment variables at all.
// ---------------------------------------------------------------------------
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import type { PGlite } from "@electric-sql/pglite";

type AnyDb = NodePgDatabase;

const g = globalThis as typeof globalThis & {
  __qmsPool?: Pool;
  __qmsPglite?: PGlite;
  __qmsDb?: AnyDb;
  __qmsReady?: Promise<void>;
};

export function isLocalDbUrl(url: string): boolean {
  return /(localhost|127\.0\.0\.1|::1)/.test(url);
}

export function dbMode(): "postgres" | "embedded" {
  return process.env.DATABASE_URL ? "postgres" : "embedded";
}

function createPool(): Pool {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set and embedded engine was not selected.");
  }
  if (!g.__qmsPool) {
    // Cloud PostgreSQL providers (Neon, Supabase, Railway…) REQUIRE SSL;
    // local factory servers typically do NOT support it.
    const wantsSsl = /sslmode=(require|prefer)/.test(databaseUrl) || !isLocalDbUrl(databaseUrl);
    const sslDisabled = /sslmode=disable/.test(databaseUrl);
    g.__qmsPool = new Pool({
      connectionString: databaseUrl,
      max: 10,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      ssl: sslDisabled ? false : wantsSsl ? { rejectUnauthorized: false } : false,
    });
  }
  return g.__qmsPool;
}

// Initialize once; every data entrypoint awaits this before querying.
export function initDb(): Promise<void> {
  if (g.__qmsDb) return Promise.resolve();
  if (!g.__qmsReady) {
    g.__qmsReady = (async () => {
      if (dbMode() === "embedded") {
        const { PGlite } = await import("@electric-sql/pglite");
        let client: PGlite;
        try {
          // persistent file storage (local/dev, factory single-node)
          client = new PGlite("./.pgdata");
          await client.waitReady;
        } catch {
          // read-only runtime (serverless) → in-memory demo engine
          client = new PGlite();
          await client.waitReady;
        }
        g.__qmsPglite = client;
        g.__qmsDb = drizzlePglite(client as never) as unknown as AnyDb;
      } else {
        g.__qmsDb = drizzlePg(createPool());
      }
    })();
  }
  return g.__qmsReady;
}

function getDb(): AnyDb {
  if (!g.__qmsDb) {
    throw new Error("Database not initialised — internal error (initDb was not awaited).");
  }
  return g.__qmsDb;
}

// Proxy defers real engine access until first query (after initDb resolves).
export const db: NodePgDatabase = new Proxy({} as NodePgDatabase, {
  get(_target, prop, receiver) {
    const real = getDb() as unknown as Record<PropertyKey, unknown>;
    const value = Reflect.get(real, prop, receiver);
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(real) : value;
  },
});

// Raw multi-statement executor used by the auto-bootstrap DDL.
export async function execRaw(text: string): Promise<void> {
  if (g.__qmsPglite) {
    await g.__qmsPglite.exec(text);
    return;
  }
  await createPool().query(text);
}
