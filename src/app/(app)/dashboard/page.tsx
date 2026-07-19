import { db } from "@/db";
import {
  nonconformities, capas, risks, hseEvents, customers, complaints,
  kpis, kpiValues, calibrations, audits, consumptions, activityLogs,
} from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import Dashboard from "@/components/dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureSeeded();

  let data = null;
  try {
    const [ncs, caps, rks, hse, cust, cmps, kpi, kvals, cal, aud, cons, logs] = await Promise.all([
      db.select().from(nonconformities), db.select().from(capas), db.select().from(risks),
      db.select().from(hseEvents), db.select().from(customers), db.select().from(complaints),
      db.select().from(kpis), db.select().from(kpiValues), db.select().from(calibrations),
      db.select().from(audits), db.select().from(consumptions), db.select().from(activityLogs),
    ]);

    const today = new Date().toISOString().slice(0, 10);

    // ---- KPI achievement gauge
    let sum = 0;
    for (const k of kpi) {
      const t = k.target ?? 0, c = k.current ?? 0;
      let ach = 100;
      if (k.direction === "کمتر = بهتر") ach = c <= 0 ? 100 : Math.min(130, (t / Math.max(c, 0.01)) * 100);
      else if (t > 0) ach = (c / t) * 100;
      sum += Math.min(130, ach);
    }
    const qualityIndex = kpi.length ? Math.round((sum / kpi.length) * 10) / 10 : 100;

    // ---- trend (QA index KPI history)
    const qaKpi = kpi.find((k) => k.code === "KPI-QA-01") || kpi[0];
    const trend = qaKpi
      ? kvals.filter((v) => v.kpiId === qaKpi.id).map((v) => ({ period: v.period, value: v.value, target: qaKpi.target }))
      : [];

    // ---- NC pareto
    const pareto: Record<string, number> = {};
    ncs.forEach((n) => { pareto[n.category] = (pareto[n.category] || 0) + 1; });
    const paretoRows = Object.entries(pareto).sort((a, b) => b[1] - a[1]);
    let cum = 0;
    const total = ncs.length || 1;
    const paretoData = paretoRows.map(([category, count]) => {
      cum += count;
      return { category, count, cumulative: Math.round((cum / total) * 100) };
    });

    // ---- NC status donut
    const ncStatus: Record<string, number> = {};
    ncs.forEach((n) => { ncStatus[n.status] = (ncStatus[n.status] || 0) + 1; });

    // ---- audits per factory
    const auditByFactory: Record<number, { name: string; count: number; scoreSum: number; scored: number }> = {};
    aud.forEach((a) => {
      const fid = a.factoryId ?? 0;
      if (!auditByFactory[fid]) auditByFactory[fid] = { name: `#${fid}`, count: 0, scoreSum: 0, scored: 0 };
      auditByFactory[fid].count++;
      if (a.score) { auditByFactory[fid].scoreSum += a.score; auditByFactory[fid].scored++; }
    });

    // ---- factory names map is resolved client-side via factories module; use id labels here
    const auditsBar = Object.values(auditByFactory).map((f) => ({
      name: f.name, count: f.count, score: f.scored ? Math.round(f.scoreSum / f.scored) : 0,
    }));

    // ---- radar: standards avg score
    const stdScore: Record<string, { sum: number; n: number }> = {};
    aud.forEach((a) => {
      if (!a.score) return;
      const key = a.standard.split(" ")[1]?.split(":")[0] || a.standard;
      if (!stdScore[key]) stdScore[key] = { sum: 0, n: 0 };
      stdScore[key].sum += a.score; stdScore[key].n++;
    });
    const radar = Object.entries(stdScore).map(([std, v]) => ({ std: `ISO ${std}`, score: Math.round(v.sum / v.n), full: 100 }));

    // ---- capa funnel
    const funnelOrder = ["باز", "در حال اقدام", "منتظر تأیید اثربخشی", "بسته"];
    const funnel = funnelOrder.map((stage) => ({ stage, count: caps.filter((c) => c.status === stage).length }))
      .concat([{ stage: "معوق", count: caps.filter((c) => c.status === "معوق").length }])
      .filter((f) => f.count > 0);

    // ---- SPC control chart from consumption deviation
    const consOrdered = [...cons].reverse();
    const values = consOrdered.map((c) => c.deviationPct ?? 0);
    const mean = values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0;
    const sd = values.length ? Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length) : 0;
    const spc = consOrdered.map((c) => ({ period: c.period ?? "", value: c.deviationPct ?? 0 }));
    const spcLimits = { mean: Math.round(mean * 10) / 10, ucl: Math.round((mean + 3 * sd) * 10) / 10, lcl: Math.round((mean - 3 * sd) * 10) / 10 };

    // ---- risk heatmap counts
    const heat: Record<string, number> = {};
    rks.forEach((r) => { heat[`${r.probability}-${r.severity}`] = (heat[`${r.probability}-${r.severity}`] || 0) + 1; });

    // ---- complaints / CRM
    const avgCsat = cust.length ? Math.round(cust.reduce((s, c) => s + (c.csat ?? 0), 0) / cust.length) : 0;
    const avgNps = cust.length ? Math.round(cust.reduce((s, c) => s + (c.nps ?? 0), 0) / cust.length) : 0;

    data = {
      cards: [
        { label: "شاخص جامع کیفیت", value: qualityIndex, suffix: "٪", icon: "Gauge", tone: "gold" },
        { label: "عدم‌انطباق‌های باز", value: ncs.filter((n) => n.status !== "بسته").length, suffix: "", icon: "AlertOctagon", tone: "rose" },
        { label: "CAPA معوق", value: caps.filter((c) => c.dueDate && c.dueDate < today && c.status !== "بسته").length, suffix: "", icon: "Wrench", tone: "amber" },
        { label: "ریسک بحرانی / زیاد", value: rks.filter((r) => r.level === "بحرانی" || r.level === "زیاد").length, suffix: "", icon: "ShieldAlert", tone: "violet" },
        { label: "شکایات باز", value: cmps.filter((c) => c.status !== "بسته").length, suffix: "", icon: "MessageSquareWarning", tone: "sky" },
        { label: "کالیبراسیون‌های محل سررسید", value: cal.filter((c) => c.status !== "معتبر").length, suffix: "", icon: "Ruler", tone: "emerald" },
      ],
      qualityIndex, trend, paretoData, ncStatus, auditsBar, radar, funnel, spc, spcLimits, heat,
      crm: { csat: avgCsat, nps: avgNps, customers: cust.length, atRisk: cust.filter((c) => c.status === "در معرض خطر").length },
      recentLogs: logs.slice(-8).reverse().map((l) => ({
        id: l.id, userName: l.userName ?? "—", action: l.action, module: l.module, details: l.details ?? "", at: l.createdAt?.toISOString?.() ?? "",
      })),
      alerts: [
        ...caps.filter((c) => c.dueDate && c.dueDate < today && c.status !== "بسته").slice(0, 2).map((c) => `CAPA معوق: «${c.title}» — مهلت ${c.dueDate}`),
        ...cal.filter((c) => c.status === "سررسید گذشته").map((c) => `کالیبراسیون سررسیدگذشته: ${c.instrument}`),
        ...rks.filter((r) => r.level === "بحرانی").slice(0, 2).map((r) => `ریسک بحرانی: «${r.title}» (RPN ${r.rpn})`),
      ],
      hse: {
        incidents: hse.filter((h) => h.type === "حادثه").length,
        nearMiss: hse.filter((h) => h.type.includes("Near Miss")).length,
        lostDays: hse.reduce((s, h) => s + (h.lostDays ?? 0), 0),
      },
    };
  } catch (e) {
    console.error("dashboard build error:", e);
  }

  if (!data) {
    return (
      <div className="glass rounded-2xl p-12 text-center text-sm text-[var(--muted)]">
        در حال آماده‌سازی پایگاه‌داده… لطفاً چند لحظه دیگر صفحه را تازه‌سازی کنید.
      </div>
    );
  }
  return <Dashboard data={data} />;
}
