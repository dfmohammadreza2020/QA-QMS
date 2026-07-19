// Session & credential helpers (server-only)
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db, initDb } from "@/db";
import { users, activityLogs } from "@/db/schema";
import { eq } from "drizzle-orm";

const COOKIE = "qms_session";
const SECRET = process.env.SESSION_SECRET || "baspar-qms-dev-secret-2026";

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(`qms::${password}::baspar`).digest("hex");
}

function sign(id: number): string {
  return crypto.createHmac("sha256", SECRET).update(String(id)).digest("hex").slice(0, 32);
}

export function sessionValue(userId: number): string {
  return `${userId}.${sign(userId)}`;
}

export function verifySession(value?: string): number | null {
  if (!value) return null;
  const [idStr, sig] = value.split(".");
  const id = Number(idStr);
  if (!id || !sig) return null;
  return sign(id) === sig ? id : null;
}

export type SessionUser = {
  id: number;
  name: string;
  role: string;
  username: string;
  factoryId: number | null;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const id = verifySession(store.get(COOKIE)?.value);
  if (!id) return null;
  await initDb();
  const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
  const u = rows[0];
  if (!u || u.status !== "فعال") return null;
  return { id: u.id, name: u.name, role: u.role, username: u.username, factoryId: u.factoryId };
}

export async function logActivity(
  userName: string | null,
  action: string,
  module: string,
  recordId: number | null = null,
  details: string | null = null,
) {
  try {
    await db.insert(activityLogs).values({ userName, action, module, recordId, details });
  } catch {
    // never block business flow on audit-log failure
  }
}

export { COOKIE };
