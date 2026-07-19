import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { registry } from "@/server/registry";
import { getSessionUser, logActivity } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ module: string }> };

async function guard() {
  await ensureSeeded();
  return getSessionUser();
}

// --------------------------------------------------------------- GET (list)
export async function GET(req: NextRequest, ctx: Ctx) {
  const user = await guard();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { module } = await ctx.params;
  const entry = registry[module];
  if (!entry) return NextResponse.json({ error: "ماژول یافت نشد." }, { status: 404 });

  const table = entry.table as PgTable;
  let rows = (await db.select().from(table)) as Record<string, unknown>[];
  if (entry.afterRead) rows = entry.afterRead(rows);
  rows = [...rows].sort((a, b) => Number(b.id ?? 0) - Number(a.id ?? 0));
  return NextResponse.json({ rows, total: rows.length });
}

// --------------------------------------------------------------- POST (create)
export async function POST(req: NextRequest, ctx: Ctx) {
  const user = await guard();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { module } = await ctx.params;
  const entry = registry[module];
  if (!entry || entry.readOnly) return NextResponse.json({ error: "عملیات مجاز نیست." }, { status: 403 });

  let data = (await req.json()) as Record<string, unknown>;
  delete data.id;
  if (entry.beforeSave) data = entry.beforeSave(data, true);

  const table = entry.table as PgTable;
  const inserted = await db.insert(table as never).values(data as never).returning();
  const row = (inserted as Record<string, unknown>[])[0];
  await logActivity(user.name, "ایجاد", entry.label, Number(row?.id ?? 0) || null, String(data.title ?? data.name ?? data.code ?? ""));
  const out = entry.afterRead ? entry.afterRead([row])[0] : row;
  return NextResponse.json({ row: out });
}

// --------------------------------------------------------------- PATCH (update)
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const user = await guard();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { module } = await ctx.params;
  const entry = registry[module];
  if (!entry || entry.readOnly) return NextResponse.json({ error: "عملیات مجاز نیست." }, { status: 403 });

  const body = (await req.json()) as Record<string, unknown>;
  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: "شناسه الزامی است." }, { status: 400 });
  let data = { ...body };
  delete data.id;
  if (entry.beforeSave) data = entry.beforeSave(data, false);

  const table = entry.table as PgTable & { id: never };
  const updated = await db.update(table).set(data as never).where(eq(table.id, id)).returning();
  await logActivity(user.name, "ویرایش", entry.label, id, `به‌روزرسانی رکورد ${id}`);
  const row = (updated as Record<string, unknown>[])[0];
  const out = entry.afterRead && row ? entry.afterRead([row])[0] : row;
  return NextResponse.json({ row: out });
}

// --------------------------------------------------------------- DELETE
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const user = await guard();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { module } = await ctx.params;
  const entry = registry[module];
  if (!entry || entry.readOnly) return NextResponse.json({ error: "عملیات مجاز نیست." }, { status: 403 });

  const body = (await req.json()) as { id?: number };
  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: "شناسه الزامی است." }, { status: 400 });

  const table = entry.table as PgTable & { id: never };
  await db.delete(table).where(eq(table.id, id));
  await logActivity(user.name, "حذف", entry.label, id, `حذف رکورد ${id}`);
  return NextResponse.json({ ok: true });
}
