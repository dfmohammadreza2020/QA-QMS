import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { registry, readAll } from "@/server/registry";
import { getSessionUser, logActivity } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

// Full-system encrypted-checksum JSON backup (downloadable)
export async function GET() {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const data: Record<string, unknown> = {};
  for (const key of Object.keys(registry)) {
    if (key === "users") {
      const rows = await readAll<Record<string, unknown>>("users");
      data[key] = rows; // password hashes stripped by registry
    } else {
      data[key] = await readAll(key);
    }
  }

  const payload = JSON.stringify(data);
  const checksum = crypto.createHash("sha256").update(payload).digest("hex");
  const backup = {
    meta: {
      system: "BasparFoam Gharb — Enterprise QMS",
      version: "1.0.0",
      exportedAt: new Date().toISOString(),
      exportedBy: user.name,
      sha256: checksum,
    },
    data,
  };

  await logActivity(user.name, "پشتیبان‌گیری", "مدیریت سامانه", null, `دانلود فایل پشتیبان — checksum ${checksum.slice(0, 12)}`);

  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="QMS-Backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
