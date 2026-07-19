"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck, Lock, KeyRound, Download, History, Server, DatabaseBackup,
  Fingerprint, Globe, Award, CheckCircle2, Loader2,
} from "lucide-react";
import { STANDARDS } from "@/config/modules";
import { faDateTime, faNum } from "@/lib/format";

type Log = { id: number; userName: string; action: string; module: string; details: string; createdAt: string };

export default function SettingsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetch("/api/crud/activityLogs").then((r) => r.json()).then((d) => setLogs(d.rows || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  async function backup() {
    setDownloading(true);
    try {
      const res = await fetch("/api/backup");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = res.headers.get("Content-Disposition")?.split("filename=")[1]?.replace(/"/g, "") || "QMS-Backup.json";
      a.click();
    } catch { /* noop */ }
    setDownloading(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black">امنیت، استانداردها و <span className="gold-text">پشتیبان‌گیری</span></h1>
        <p className="text-xs text-[var(--muted)] mt-2">مدیریت امنیت سامانه، ردیابی فعالیت‌ها و نسخه پشتیبان کامل داده‌ها</p>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* security status */}
        <div className="glass rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold"><ShieldCheck size={17} className="text-gold-400" /> وضعیت امنیتی</div>
          {[
            { icon: <Lock size={14} />, t: "رمزنگاری نشست (HMAC-SHA256)" },
            { icon: <KeyRound size={14} />, t: "هش رمز عبور (Salted SHA-256)" },
            { icon: <Fingerprint size={14} />, t: "دسترسی نقش‌محور (RBAC) — ۸ نقش" },
            { icon: <History size={14} />, t: "ثبت کامل Audit Log" },
            { icon: <Globe size={14} />, t: "آماده استقرار در شبکه داخلی / Cloud" },
          ].map((x) => (
            <div key={x.t} className="flex items-center gap-2.5 text-xs text-[var(--muted)]">
              <span className="text-gold-400">{x.icon}</span> {x.t}
              <CheckCircle2 size={13} className="mr-auto text-emerald-400" />
            </div>
          ))}
        </div>

        {/* backup */}
        <div className="glass rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold"><DatabaseBackup size={17} className="text-gold-400" /> پشتیبان‌گیری</div>
          <p className="text-xs text-[var(--muted)] leading-6">
            فایل پشتیبان شامل تمام جداول سامانه با <b className="text-gold-300">امضای دیجیتال SHA-256</b> برای کنترل صحت است.
          </p>
          <button onClick={backup} disabled={downloading}
            className="w-full rounded-xl bg-gradient-to-l from-gold-600 to-gold-400 text-black font-black py-3 text-sm flex items-center justify-center gap-2 hover:shadow-[0_8px_30px_-8px_rgba(212,175,55,0.6)] transition-all disabled:opacity-60">
            {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            دانلود فایل پشتیبان کامل (JSON)
          </button>
          <div className="text-[10px] text-[var(--muted)] flex items-center gap-1.5">
            <Server size={12} /> بازیابی: از طریق مدیر سیستم (سرکار کشفی) با ابزار Restore
          </div>
        </div>

        {/* standards */}
        <div className="glass rounded-2xl p-5 md:col-span-2">
          <div className="flex items-center gap-2 text-sm font-bold mb-4"><Award size={17} className="text-gold-400" /> چارچوب استانداردهای سازمان</div>
          <div className="flex flex-wrap gap-2">
            {STANDARDS.map((s) => (
              <span key={s} className="text-[11px] rounded-full border border-gold-500/30 bg-gold-500/10 text-gold-300 px-3.5 py-1.5 hover:bg-gold-500/20 transition-colors cursor-default">
                {s}
              </span>
            ))}
          </div>
          <p className="text-[10px] text-[var(--muted)] mt-4 leading-5">
            ساختار سامانه بر اساس رویکرد فرآیندی PDCA، تفکر ریسک‌محور (Risk-Based Thinking) و الزامات مستندسازی بند ۷.۵ ایزو
            ۹۰۰۱ طراحی شده و برای توسعه به استاندارد IATF 16949 صنعت خودرو آماده است.
          </p>
        </div>
      </div>

      {/* audit trail */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2 text-sm font-bold"><History size={16} className="text-gold-400" /> لاگ فعالیت کاربران (Audit Trail)</div>
          <span className="text-[10px] text-[var(--muted)]">{faNum(logs.length)} رویداد ثبت‌شده</span>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-14 text-[var(--muted)] gap-2"><Loader2 size={18} className="animate-spin text-gold-400" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface)] border-b border-[var(--border)]">
                  {["#", "کاربر", "اقدام", "ماژول", "جزئیات", "زمان"].map((h) => (
                    <th key={h} className="px-4 py-3 text-right font-bold text-[var(--muted)] whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 15).map((l, i) => (
                  <tr key={l.id} className="border-b border-[var(--border)]/50 hover:bg-gold-500/[0.04]">
                    <td className="px-4 py-2.5 text-[var(--muted)]">{faNum(i + 1)}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{l.userName ?? "—"}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                        l.action === "حذف" ? "text-rose-300 bg-rose-500/10 border-rose-500/30"
                        : l.action === "ایجاد" ? "text-emerald-300 bg-emerald-500/10 border-emerald-500/30"
                        : l.action === "ویرایش" ? "text-amber-300 bg-amber-500/10 border-amber-500/30"
                        : "text-sky-300 bg-sky-500/10 border-sky-500/30"}`}>{l.action}</span>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[var(--muted)]">{l.module}</td>
                    <td className="px-4 py-2.5 max-w-[320px] truncate text-[var(--muted)]">{l.details ?? "—"}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[var(--muted)]">{l.createdAt ? faDateTime(l.createdAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
