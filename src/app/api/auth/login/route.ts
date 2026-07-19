import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, sessionValue, COOKIE, logActivity } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const { username, password } = await req.json().catch(() => ({}));
    if (!username || !password) {
      return NextResponse.json({ error: "نام کاربری و رمز عبور الزامی است." }, { status: 400 });
    }
    const rows = await db.select().from(users).where(eq(users.username, String(username))).limit(1);
    const u = rows[0];
    if (!u || u.passwordHash !== hashPassword(String(password))) {
      return NextResponse.json({ error: "نام کاربری یا رمز عبور صحیح نیست." }, { status: 401 });
    }
    if (u.status !== "فعال") {
      return NextResponse.json({ error: "حساب کاربری غیرفعال است؛ با مدیر سیستم (سرکار کشفی) تماس بگیرید." }, { status: 403 });
    }
    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, u.id));
    await logActivity(u.name, "ورود", "احراز هویت", u.id, `ورود موفق با نقش ${u.role}`);
    const res = NextResponse.json({ ok: true, user: { id: u.id, name: u.name, role: u.role } });
    res.cookies.set(COOKIE, sessionValue(u.id), {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 9,
    });
    return res;
  } catch (e) {
    console.error("login error:", e);
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.startsWith("DATABASE_URL is not set")) {
      return NextResponse.json(
        { error: "متغیر DATABASE_URL در سرور تنظیم نشده است؛ در تنظیمات هاست (Vercel/سرور) آن را مقداردهی کنید." },
        { status: 500 },
      );
    }
    if (/ssl|SSL/.test(msg)) {
      return NextResponse.json(
        { error: "خطای SSL اتصال دیتابیس؛ اگر دیتابیس ابری است sslmode=require و اگر محلی است sslmode=disable را به انتهای DATABASE_URL اضافه کنید." },
        { status: 500 },
      );
    }
    if (/ECONNREFUSED|timeout|ETIMEDOUT|ENOTFOUND|no pg_hba/i.test(msg)) {
      return NextResponse.json(
        { error: "سرور PostgreSQL پاسخ نمی‌دهد؛ آدرس، پورت و دسترس‌پذیری شبکه DATABASE_URL را بررسی کنید." },
        { status: 500 },
      );
    }
    if (/password authentication failed/i.test(msg)) {
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور دیتابیس (در DATABASE_URL) اشتباه است." },
        { status: 500 },
      );
    }
    return NextResponse.json(
      { error: `خطای پایگاه‌داده: ${msg.slice(0, 120)}` },
      { status: 500 },
    );
  }
}
