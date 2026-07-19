"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  User, Lock, Eye, EyeOff, RefreshCw, LogIn,
  Factory, Award, Network, Sparkles, Phone,
} from "lucide-react";
import { faNum } from "@/lib/format";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "خطا در ورود؛ دوباره تلاش کنید.");
        setLoading(false);
        return;
      }
      window.location.href = "/dashboard";
    } catch {
      setError("خطای ارتباط با سرور؛ اتصال اینترنت را بررسی کنید.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.2fr_1fr] ambient">
      {/* ------------------------------------------------ Brand panel */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden">
        <Image src="/images/industrial-hero.jpg" alt="سایت تولیدی بسپارفوم غرب" fill priority className="object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-l from-[#060605] via-[#060605cc] to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060605] via-transparent to-[#06060580]" />

        <div className="relative z-10 p-12 flex items-center gap-4">
          <div className="relative w-16 h-16 rounded-2xl overflow-hidden gold-ring">
            <Image src="/images/logo.png" alt="لوگو" fill className="object-cover" />
          </div>
          <div>
            <div className="gold-text text-xl font-black">شرکت دانش‌بنیان بسپارفوم غرب</div>
            <div className="text-xs text-[var(--muted)] tracking-widest mt-1">BASPARFOAM GHARB — KNOWLEDGE-BASED CO.</div>
          </div>
        </div>

        <div className="relative z-10 p-12 space-y-8 max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 text-xs text-gold-300 mb-6">
              <Sparkles size={14} />
              سامانه جامع تضمین کیفیت — نسل جدید Enterprise QMS
            </div>
            <h1 className="text-4xl xl:text-5xl font-black leading-[1.25]">
              <span className="shimmer">تضمین کیفیت،</span>
              <br />
              <span className="text-[var(--text)]">از داده تا تصمیم، یکپارچه.</span>
            </h1>
            <p className="mt-6 text-sm leading-8 text-[var(--muted)]">
              شرکت دانش‌بنیان بسپارفوم غرب از پیشروان تولید فوم‌های پلیمری، عایق‌های صنعتی و محصولات
              بسته‌بندی در غرب کشور است. این سامانه، زیرساخت یکپارچه مدیریت کیفیت، ممیزی، اقدامات
              اصلاحی، ریسک، HSE و تجربه مشتری در تمامی سایت‌های تولیدی سازمان است — طراحی‌شده بر
              مبنای استانداردهای ISO 9001، ISO 14001، ISO 45001، ISO 10002 و ISO 31000.
            </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25 }} className="grid grid-cols-3 gap-4">
            {[
              { icon: <Factory size={20} />, k: "۷", t: "سایت تولیدی و اداری" },
              { icon: <Award size={20} />, k: "۹", t: "استاندارد بین‌المللی" },
              { icon: <Network size={20} />, k: "۱۴", t: "واحد سازمانی یکپارچه" },
            ].map((s) => (
              <div key={s.t} className="glass rounded-2xl p-4 text-center hover:scale-[1.03] transition-transform">
                <div className="mx-auto w-10 h-10 rounded-xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400 mb-3">{s.icon}</div>
                <div className="gold-text text-2xl font-black">{faNum(s.k)}</div>
                <div className="text-[11px] text-[var(--muted)] mt-1">{s.t}</div>
              </div>
            ))}
          </motion.div>
        </div>

        <div className="relative z-10 p-12 text-[11px] text-[var(--muted)] flex items-center justify-between">
          <span>نسخه {faNum("1.0.0")} — تمامی داده‌ها محرمانه سازمانی است.</span>
          <span className="flex items-center gap-2"><Phone size={12} /> پشتیبانی: سرکار خانم صغری کشفی (مدیر سیستم)</span>
        </div>
      </div>

      {/* ------------------------------------------------ Form panel */}
      <div className="flex items-center justify-center p-6 relative">
        <div className="absolute inset-0 lg:hidden">
          <Image src="/images/industrial-hero.jpg" alt="" fill className="object-cover opacity-25" />
          <div className="absolute inset-0 bg-[#060605d9]" />
        </div>

        <motion.div initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.7 }}
          className="relative z-10 w-full max-w-md">
          <div className="glass-strong rounded-3xl p-8 gold-ring shadow-2xl">
            <div className="flex flex-col items-center text-center mb-8">
              <div className="relative w-24 h-24 rounded-3xl overflow-hidden gold-ring floaty">
                <Image src="/images/logo.png" alt="لوگوی بسپارفوم غرب" fill className="object-cover" priority />
              </div>
              <h2 className="gold-text text-2xl font-black mt-5">ورود به سامانه QMS</h2>
              <p className="text-xs text-[var(--muted)] mt-2">احراز هویت امن با نشست رمزنگاری‌شده (JWT-Grade Session)</p>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="text-xs text-[var(--muted)] flex items-center gap-1.5 mb-1.5"><User size={13} /> نام کاربری</span>
                <input className="field" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="مثال: admin" autoComplete="username" required />
              </label>

              <label className="block">
                <span className="text-xs text-[var(--muted)] flex items-center gap-1.5 mb-1.5"><Lock size={13} /> رمز عبور</span>
                <div className="relative">
                  <input className="field pl-11" type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" required />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-gold-400 transition-colors">
                    {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </label>

              {error && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-2.5 space-y-2">
                  <div className="font-bold">{error}</div>
                  {error.includes("DATABASE_URL") && (
                    <div className="text-[10px] leading-5 text-rose-200/80 border-t border-rose-500/20 pt-2">
                      راهنمای رفع (مدیر سرور): در Vercel → Settings → Environment Variables مقدار
                      <span className="font-mono" dir="ltr"> DATABASE_URL </span>
                      را با رشته اتصال PostgreSQL (مثل Neon/Supabase) بگذارید و Redeploy کنید. برای مشاهده علت دقیق، آدرس
                      <span className="font-mono" dir="ltr"> /api/health </span>
                      را باز کنید.
                    </div>
                  )}
                </motion.div>
              )}

              <button type="submit" disabled={loading}
                className="w-full group relative overflow-hidden rounded-xl bg-gradient-to-l from-gold-600 via-gold-500 to-gold-400 text-black font-black py-3.5 flex items-center justify-center gap-2 hover:shadow-[0_10px_40px_-10px_rgba(212,175,55,0.6)] transition-all disabled:opacity-60">
                {loading ? <RefreshCw size={18} className="animate-spin" /> : <LogIn size={18} className="group-hover:-translate-x-1 transition-transform" />}
                {loading ? "در حال احراز هویت…" : "ورود به سامانه"}
              </button>

              <div className="flex items-center justify-between text-[11px] pt-1">
                <button type="button" onClick={() => setShowHelp(!showHelp)} className="text-gold-400 hover:text-gold-300 transition-colors">فراموشی رمز عبور؟</button>
                <span className="text-[var(--muted)]">ورود دومرحله‌ای (۲FA) — از تنظیمات فعال می‌شود</span>
              </div>

              {showHelp && (
                <div className="text-[11px] leading-6 text-[var(--muted)] glass rounded-xl px-4 py-3">
                  برای بازیابی رمز عبور با مدیر سیستم، <span className="text-gold-300">سرکار خانم صغری کشفی</span> (مسئول مدیریت امنیت و کاربران) تماس بگیرید.
                  <div className="mt-2 pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
                    <span>حساب نمایشی: <span className="text-gold-300 font-bold" dir="ltr">admin / admin123</span></span>
                    <button type="button" onClick={() => { setUsername("admin"); setPassword("admin123"); }}
                      className="text-gold-400 hover:text-gold-300 border border-gold-500/30 rounded-lg px-2.5 py-1 text-[10px] transition-colors">
                      پر کردن خودکار
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>

          <p className="text-center text-[10px] text-[var(--muted)] mt-6">
            © {faNum("2026")} شرکت دانش‌بنیان بسپارفوم غرب — سامانه جامع مدیریت کیفیت سازمانی
          </p>
        </motion.div>
      </div>
    </div>
  );
}
