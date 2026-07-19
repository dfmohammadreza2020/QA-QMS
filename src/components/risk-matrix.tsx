"use client";

import { useEffect, useMemo, useState } from "react";
import { Grid3X3 } from "lucide-react";
import { faNum } from "@/lib/format";

type RiskRow = { id: number; title: string; probability: number; severity: number; rpn: number; level: string };

function cellColor(score: number) {
  if (score >= 15) return "bg-rose-600/80 border-rose-400/60";
  if (score >= 10) return "bg-amber-500/80 border-amber-400/60";
  if (score >= 5) return "bg-yellow-400/70 border-yellow-300/60";
  return "bg-emerald-600/70 border-emerald-400/50";
}

export default function RiskMatrix() {
  const [risks, setRisks] = useState<RiskRow[]>([]);
  useEffect(() => {
    fetch("/api/crud/risks").then((r) => r.json()).then((d) => setRisks(d.rows || [])).catch(() => {});
  }, []);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    risks.forEach((r) => { m[`${r.probability}-${r.severity}`] = (m[`${r.probability}-${r.severity}`] || 0) + 1; });
    return m;
  }, [risks]);

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <Grid3X3 size={17} className="text-gold-400" />
        <b className="text-sm">ماتریس ریسک ۵×۵ (Heat Map)</b>
        <div className="mr-auto flex items-center gap-3 text-[10px] text-[var(--muted)]">
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded bg-emerald-600 inline-block" /> کم</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded bg-yellow-400 inline-block" /> متوسط</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded bg-amber-500 inline-block" /> زیاد</span>
          <span className="flex items-center gap-1"><i className="w-3 h-3 rounded bg-rose-600 inline-block" /> بحرانی</span>
        </div>
      </div>

      <div className="grid gap-1.5" style={{ gridTemplateColumns: "auto repeat(5, 1fr)" }}>
        <div />
        {[1, 2, 3, 4, 5].map((s) => (
          <div key={s} className="text-center text-[10px] text-[var(--muted)] pb-1">شدت {faNum(s)}</div>
        ))}
        {[5, 4, 3, 2, 1].map((p) => (
          <Row key={p} p={p} counts={counts} />
        ))}
        <div className="text-left text-[10px] text-[var(--muted)] pl-2 flex items-center justify-end">احتمال</div>
      </div>
    </div>
  );
}

function Row({ p, counts }: { p: number; counts: Record<string, number> }) {
  return (
    <>
      <div className="text-[10px] text-[var(--muted)] flex items-center justify-center w-14">احتمال {faNum(p)}</div>
      {[1, 2, 3, 4, 5].map((s) => {
        const score = p * s;
        const n = counts[`${p}-${s}`] || 0;
        return (
          <div key={s} className={`rounded-xl border h-12 flex items-center justify-center gap-2 text-[11px] font-bold text-black/80 transition-transform hover:scale-[1.03] ${cellColor(score)}`}>
            <span>{faNum(score)}</span>
            {n > 0 && <span className="w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center text-[10px]">{faNum(n)}</span>}
          </div>
        );
      })}
    </>
  );
}
