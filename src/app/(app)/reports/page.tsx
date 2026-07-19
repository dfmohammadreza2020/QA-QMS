"use client";

import { useEffect, useMemo, useState } from "react";
import { Printer, Download, FileJson, FileSpreadsheet, Stamp, QrCode, Loader2, CalendarClock } from "lucide-react";
import Image from "next/image";
import { moduleDefs } from "@/config/modules";
import { DynIcon } from "@/lib/icons";
import { faNum, faDate } from "@/lib/format";

type Row = Record<string, unknown> & { id: number };

export default function ReportsPage() {
  const [active, setActive] = useState<string>("kpis");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const def = moduleDefs.find((m) => m.key === active)!;
  const fields = def.fields.filter((f) => !f.hideInTable);
  // deterministic tracking code derived purely from the loaded snapshot
  const trackingCode = useMemo(() => {
    const seed = `${active}:${rows.length}:${rows[0]?.id ?? 0}:${rows[rows.length - 1]?.id ?? 0}`;
    let h = 0;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return `QMS-${active.slice(0, 3).toUpperCase()}-${h.toString(36).toUpperCase().padStart(6, "0")}`;
  }, [active, rows]);

  // data fetch — async state updates only (React-compiler safe)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/crud/${active}`);
        const data = await res.json();
        if (!cancelled) setRows(data.rows || []);
      } catch {
        if (!cancelled) setRows([]);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [active]);

  function downloadCsv() {
    const header = fields.map((f) => f.label);
    const lines = rows.map((r) => fields.map((f) => `"${String(r[f.key] ?? "").replace(/"/g, '""')}"`).join(","));
    const csv = "\uFEFF" + [header.map((h) => `"${h}"`).join(","), ...lines].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `report-${active}.csv`; a.click();
  }

  function downloadJson() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ report: def.title, rows }, null, 2)], { type: "application/json" }));
    a.download = `report-${active}.json`; a.click();
  }

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl font-black">مرکز <span className="gold-text">گزارش‌گیری</span></h1>
        <p className="text-xs text-[var(--muted)] mt-2">گزارش‌های مدیریتی با سربرگ رسمی، شماره نسخه، کد رهگیری و خروجی CSV / JSON / چاپ مستقیم</p>
      </div>

      {/* report templates */}
      <div className="no-print grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        {moduleDefs.filter((m) => m.key !== "activityLogs").map((m) => (
          <button key={m.key} onClick={() => setActive(m.key)}
            className={`rounded-2xl border p-4 text-center transition-all hover:scale-[1.03] ${
              active === m.key ? "border-gold-500/50 bg-gold-500/10 text-gold-300" : "glass text-[var(--muted)] hover:text-gold-300"}`}>
            <div className="mx-auto w-9 h-9 rounded-xl bg-gold-500/10 border border-gold-500/25 flex items-center justify-center mb-2">
              <DynIcon name={m.icon} size={16} />
            </div>
            <div className="text-[10.5px] leading-4 font-bold">{m.title}</div>
          </button>
        ))}
      </div>

      {/* actions */}
      <div className="no-print glass rounded-2xl p-4 flex flex-wrap items-center gap-2">
        <button onClick={downloadCsv} className="flex items-center gap-1.5 text-xs glass rounded-xl px-4 py-2.5 hover:text-gold-300 transition-colors">
          <FileSpreadsheet size={15} className="text-emerald-400" /> خروجی Excel (CSV)
        </button>
        <button onClick={downloadJson} className="flex items-center gap-1.5 text-xs glass rounded-xl px-4 py-2.5 hover:text-gold-300 transition-colors">
          <FileJson size={15} className="text-sky-400" /> خروجی JSON
        </button>
        <button onClick={() => window.print()} className="flex items-center gap-1.5 text-xs rounded-xl px-4 py-2.5 bg-gradient-to-l from-gold-600 to-gold-400 text-black font-bold hover:shadow-[0_8px_30px_-8px_rgba(212,175,55,0.6)] transition-all">
          <Printer size={15} /> چاپ با سربرگ رسمی
        </button>
        <div className="mr-auto flex items-center gap-4 text-[10px] text-[var(--muted)]">
          <span className="flex items-center gap-1"><Stamp size={13} className="text-gold-400" /> امضای دیجیتال مدیر سیستم</span>
          <span className="flex items-center gap-1"><QrCode size={13} className="text-gold-400" /> کد رهگیری گزارش</span>
        </div>
      </div>

      {/* printable report */}
      <div id="print-zone" className="glass rounded-2xl overflow-hidden">
        {/* letterhead */}
        <div className="flex items-center justify-between px-6 py-5 border-b-2 border-gold-500/40 bg-gradient-to-l from-gold-500/10 to-transparent">
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 rounded-xl overflow-hidden gold-ring">
              <Image src="/images/logo.png" alt="لوگو" fill className="object-cover" />
            </div>
            <div>
              <div className="gold-text font-black">شرکت دانش‌بنیان بسپارفوم غرب</div>
              <div className="text-[10px] text-[var(--muted)]">واحد تضمین کیفیت — سامانه جامع QMS</div>
            </div>
          </div>
          <div className="text-left text-[10px] text-[var(--muted)] space-y-1">
            <div>عنوان گزارش: <b className="text-[var(--text)]">{def.title}</b></div>
            <div className="flex items-center gap-1 justify-end"><CalendarClock size={11} /> تاریخ صدور: {faDate(new Date().toISOString())}</div>
            <div>نسخه سند: {faNum("01")} | کد رهگیری: <span className="font-mono text-gold-400" dir="ltr">{trackingCode}</span></div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-[var(--muted)] gap-2"><Loader2 size={18} className="animate-spin text-gold-400" /> در حال بارگذاری…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="bg-[var(--surface)] border-b border-[var(--border)]">
                  <th className="px-4 py-3 text-right text-[var(--muted)]">ردیف</th>
                  {fields.map((f) => <th key={f.key} className="px-4 py-3 text-right text-[var(--muted)] whitespace-nowrap">{f.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 25).map((r, i) => (
                  <tr key={r.id} className="border-b border-[var(--border)]/50 hover:bg-gold-500/[0.04]">
                    <td className="px-4 py-2.5 text-[var(--muted)]">{faNum(i + 1)}</td>
                    {fields.map((f) => (
                      <td key={f.key} className="px-4 py-2.5 whitespace-nowrap max-w-[220px] truncate">
                        {f.type === "date" ? faDate(String(r[f.key] ?? "")) : typeof r[f.key] === "number" ? faNum(r[f.key] as number, 2) : String(r[f.key] ?? "—")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 25 && <div className="text-[10px] text-[var(--muted)] px-4 py-2">نمایش {faNum(25)} رکورد نخست از {faNum(rows.length)} — برای خروجی کامل از CSV استفاده کنید.</div>}
          </div>
        )}

        {/* footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--border)] text-[9px] text-[var(--muted)]">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-[conic-gradient(#d4af37_25%,transparent_0_50%,#d4af37_0_75%,transparent_0)] opacity-70" style={{ backgroundSize: "6px 6px" }} />
            <div>
              <div>تأییدکننده: سرکار خانم صغری کشفی — مدیر سیستم</div>
              <div>این گزارش به‌صورت سیستمی و بدون دست‌کاری داده صادر شده است.</div>
            </div>
          </div>
          <div dir="ltr">Page 1 of 1 — ISO 9001 §7.5 Documented Information</div>
        </div>
      </div>
    </div>
  );
}
