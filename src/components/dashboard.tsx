"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, RadarChart, PolarGrid,
  PolarAngleAxis, Radar, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid,
  RadialBarChart, RadialBar, PolarRadiusAxis, Label, ReferenceLine, LineChart, Line, Legend,
} from "recharts";
import { BellRing, Activity, HeartPulse, Clock } from "lucide-react";
import { DynIcon } from "@/lib/icons";
import { faNum, faDateTime } from "@/lib/format";

const GOLD = "#d4af37";
const C = {
  gold: "#d4af37", emerald: "#34d399", amber: "#fbbf24", rose: "#fb7185",
  sky: "#38bdf8", violet: "#a78bfa", zinc: "#a1a1aa",
};
const DONUT = ["#fb7185", "#fbbf24", "#38bdf8", "#34d399"];

interface DashboardData {
  cards: { label: string; value: number; suffix: string; icon: string; tone: string }[];
  qualityIndex: number;
  trend: { period: string; value: number; target: number | null }[];
  paretoData: { category: string; count: number; cumulative: number }[];
  ncStatus: Record<string, number>;
  auditsBar: { name: string; count: number; score: number }[];
  radar: { std: string; score: number; full: number }[];
  funnel: { stage: string; count: number }[];
  spc: { period: string; value: number }[];
  spcLimits: { mean: number; ucl: number; lcl: number };
  heat: Record<string, number>;
  crm: { csat: number; nps: number; customers: number; atRisk: number };
  recentLogs: { id: number; userName: string; action: string; module: string; details: string; at: string }[];
  alerts: string[];
  hse: { incidents: number; nearMiss: number; lostDays: number };
}

const toneMap: Record<string, string> = {
  gold: "text-gold-300 border-gold-500/30 bg-gold-500/10",
  rose: "text-rose-300 border-rose-500/30 bg-rose-500/10",
  amber: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  violet: "text-violet-300 border-violet-500/30 bg-violet-500/10",
  sky: "text-sky-300 border-sky-500/30 bg-sky-500/10",
  emerald: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
};

function ChartCard({ title, sub, children, className = "" }: { title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
      className={`glass rounded-2xl p-5 ${className}`}>
      <div className="mb-4">
        <div className="text-sm font-bold">{title}</div>
        {sub && <div className="text-[10px] text-[var(--muted)] mt-0.5">{sub}</div>}
      </div>
      {children}
    </motion.div>
  );
}

const tooltipStyle = {
  background: "rgba(10,10,8,0.92)", border: "1px solid rgba(212,175,55,0.3)",
  borderRadius: 12, fontSize: 11, direction: "rtl" as const, color: "#f4f1e6",
};

export default function Dashboard({ data }: { data: DashboardData }) {
  const [siteNames, setSiteNames] = useState<Record<number, string>>({});
  useEffect(() => {
    fetch("/api/crud/factories").then((r) => r.json()).then((d) => {
      const m: Record<number, string> = {};
      (d.rows || []).forEach((f: { id: number; name: string }) => { m[f.id] = f.name; });
      setSiteNames(m);
    }).catch(() => {});
  }, []);

  const donut = Object.entries(data.ncStatus).map(([name, value]) => ({ name, value }));
  const auditsBar = data.auditsBar.map((a) => ({
    ...a,
    name: siteNames[Number(a.name.replace("#", ""))] || a.name,
  }));
  const funnelMax = Math.max(1, ...data.funnel.map((f) => f.count));

  return (
    <div className="space-y-6">
      {/* header + gauge */}
      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div>
          <motion.h1 initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-black">
            داشبورد مدیریتی <span className="gold-text">تضمین کیفیت</span>
          </motion.h1>
          <p className="text-xs text-[var(--muted)] mt-2">نمای لحظه‌ای عملکرد کیفیت، HSE، ریسک و تجربه مشتری در تمامی سایت‌ها</p>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6">
            {data.cards.map((c, i) => (
              <motion.div key={c.label} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                className={`rounded-2xl border p-4 ${toneMap[c.tone]} hover:scale-[1.02] transition-transform`}>
                <div className="flex items-center justify-between">
                  <DynIcon name={c.icon} size={18} />
                  <span className="text-2xl font-black">{faNum(c.value)}{c.suffix}</span>
                </div>
                <div className="text-[11px] mt-2 opacity-85">{c.label}</div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* quality gauge */}
        <ChartCard title="شاخص جامع کیفیت سازمان" sub="میانگین موزون تحقق اهداف KPI واحدها">
          <div className="h-[210px]">
            <ResponsiveContainer>
              <RadialBarChart cx="50%" cy="105%" innerRadius="62%" outerRadius="100%" startAngle={180} endAngle={0}
                data={[{ value: Math.min(100, data.qualityIndex) }]}>
                <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 100]}>
                  <Label content={({ viewBox }) => {
                    const v = viewBox as { cx: number; cy: number };
                    return (
                      <text x={v.cx} y={v.cy - 18} textAnchor="middle">
                        <tspan fill={GOLD} fontSize={34} fontWeight={900}>{faNum(data.qualityIndex)}٪</tspan>
                        <tspan x={v.cx} dy={26} fill="var(--muted)" fontSize={11}>
                          {data.qualityIndex >= 90 ? "وضعیت مطلوب" : data.qualityIndex >= 80 ? "قابل قبول" : "نیازمند اقدام فوری"}
                        </tspan>
                      </text>
                    );
                  }} />
                </PolarRadiusAxis>
                <RadialBar dataKey="value" cornerRadius={12} fill="url(#gaugeGrad)" background={{ fill: "rgba(255,255,255,0.06)" }} />
                <defs>
                  <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#967622" /><stop offset="55%" stopColor="#d4af37" /><stop offset="100%" stopColor="#f5e08c" />
                  </linearGradient>
                </defs>
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between text-[10px] text-[var(--muted)] px-2 -mt-6">
            <span>۰</span><span>۵۰</span><span>۱۰۰</span>
          </div>
        </ChartCard>
      </div>

      {/* alerts strip */}
      {data.alerts.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="rounded-2xl border border-rose-500/30 bg-rose-500/[0.07] p-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="flex items-center gap-2 text-rose-300 text-xs font-bold"><BellRing size={15} /> هشدارهای فعال:</span>
          {data.alerts.slice(0, 4).map((a, i) => <span key={i} className="text-[11px] text-rose-200/80">{a}</span>)}
        </motion.div>
      )}

      {/* row: trend + pareto */}
      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard title="روند تحلیل (Trend Analysis)" sub="روند ۱۲ ماهه شاخص جامع کیفیت در برابر هدف">
          <div className="h-[260px]">
            <ResponsiveContainer>
              <AreaChart data={data.trend} margin={{ top: 8, left: 0, right: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={GOLD} stopOpacity={0.45} /><stop offset="100%" stopColor={GOLD} stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} domain={["dataMin - 4", "dataMax + 4"]} width={36} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="value" name="مقدار" stroke={GOLD} strokeWidth={2.5} fill="url(#trendFill)" />
                <Line type="stepAfter" dataKey="target" name="هدف" stroke={C.emerald} strokeWidth={1.5} strokeDasharray="6 4" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="نمودار پارتو عدم‌انطباق‌ها" sub="قاعده ۸۰/۲۰ — اولویت‌بندی اقدام اصلاحی">
          <div className="h-[260px]">
            <ResponsiveContainer>
              <BarChart data={data.paretoData} margin={{ top: 8, left: 0, right: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 9.5, fill: "var(--muted)" }} tickLine={false} axisLine={false} interval={0} angle={-12} height={52} />
                <YAxis yAxisId="r" tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} width={30} />
                <YAxis yAxisId="l" orientation="right" tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} domain={[0, 100]} unit="٪" width={36} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar yAxisId="r" dataKey="count" name="تعداد" radius={[6, 6, 0, 0]}>
                  {data.paretoData.map((_, i) => <Cell key={i} fill={i === 0 ? GOLD : "rgba(212,175,55,0.45)"} />)}
                </Bar>
                <Line yAxisId="l" type="monotone" dataKey="cumulative" name="تجمعی ٪" stroke={C.rose} strokeWidth={2} dot={{ r: 3 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* row: donut + radar + funnel */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        <ChartCard title="وضعیت عدم‌انطباق‌ها" sub="توزیع چرخه رسیدگی (Donut)">
          <div className="h-[230px]">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={donut} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={3} strokeWidth={0}>
                  {donut.map((_, i) => <Cell key={i} fill={DONUT[i % DONUT.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-3 justify-center -mt-2">
            {donut.map((d, i) => (
              <span key={d.name} className="flex items-center gap-1.5 text-[10px] text-[var(--muted)]">
                <i className="w-2.5 h-2.5 rounded-full" style={{ background: DONUT[i % DONUT.length] }} /> {d.name} ({faNum(d.value)})
              </span>
            ))}
          </div>
        </ChartCard>

        <ChartCard title="عملکرد بر اساس استاندارد" sub="میانگین امتیاز ممیزی (Radar)">
          <div className="h-[260px]">
            <ResponsiveContainer>
              <RadarChart data={data.radar} outerRadius="72%">
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="std" tick={{ fontSize: 10, fill: "var(--muted)" }} />
                <Radar dataKey="score" stroke={GOLD} fill={GOLD} fillOpacity={0.35} strokeWidth={2} />
                <Tooltip contentStyle={tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="قیف چرخه CAPA" sub="جریان اقدامات از ثبت تا بستن (Funnel)">
          <div className="space-y-3 py-2">
            {data.funnel.map((f, i) => (
              <div key={f.stage}>
                <div className="flex justify-between text-[11px] mb-1">
                  <span>{f.stage}</span><span className="font-black text-gold-300">{faNum(f.count)}</span>
                </div>
                <div className="h-3.5 rounded-full bg-[var(--surface)] overflow-hidden">
                  <motion.div initial={{ width: 0 }} whileInView={{ width: `${(f.count / funnelMax) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: i * 0.1 }}
                    className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${GOLD}, ${["#f5e08c", "#d4af37", "#b8942a", "#34d399", "#fb7185"][i % 5]})` }} />
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      {/* row: audits bar + SPC + heat */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        <ChartCard title="ممیزی و امتیاز سایت‌ها" sub="تعداد ممیزی و میانگین امتیاز هر سایت">
          <div className="h-[230px]">
            <ResponsiveContainer>
              <BarChart data={auditsBar} margin={{ top: 8, left: 0, right: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: "var(--muted)" }} tickLine={false} axisLine={false} interval={0} angle={-18} height={56} />
                <YAxis yAxisId="r" tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} allowDecimals={false} width={28} />
                <YAxis yAxisId="l" orientation="right" domain={[0, 100]} tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} width={34} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar yAxisId="r" dataKey="count" name="تعداد ممیزی" fill={C.sky} radius={[5, 5, 0, 0]} opacity={0.85} />
                <Bar yAxisId="l" dataKey="score" name="امتیاز ٪" fill={GOLD} radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="نمودار کنترل SPC — انحراف مصرف" sub={`میانگین ${faNum(data.spcLimits.mean, 1)}٪ | UCL ${faNum(data.spcLimits.ucl, 1)} / LCL ${faNum(data.spcLimits.lcl, 1)}`}>
          <div className="h-[230px]">
            <ResponsiveContainer>
              <LineChart data={data.spc} margin={{ top: 8, left: 0, right: 0, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 9, fill: "var(--muted)" }} tickLine={false} axisLine={false} interval={0} angle={-16} height={52} />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} width={36} unit="٪" />
                <Tooltip contentStyle={tooltipStyle} />
                <ReferenceLine y={data.spcLimits.ucl} stroke={C.rose} strokeDasharray="5 4" label={{ value: "UCL", fill: C.rose, fontSize: 9 }} />
                <ReferenceLine y={data.spcLimits.mean} stroke={C.zinc} strokeDasharray="3 3" label={{ value: "CL", fill: C.zinc, fontSize: 9 }} />
                <ReferenceLine y={data.spcLimits.lcl} stroke={C.rose} strokeDasharray="5 4" label={{ value: "LCL", fill: C.rose, fontSize: 9 }} />
                <Line type="monotone" dataKey="value" name="انحراف ٪" stroke={GOLD} strokeWidth={2.4} dot={{ r: 3, fill: GOLD }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Heat Map ریسک‌ها" sub="تراکم ریسک در ماتریس احتمال × شدت">
          <div className="space-y-1.5">
            {[5, 4, 3, 2, 1].map((p) => (
              <div key={p} className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((s) => {
                  const score = p * s;
                  const n = data.heat[`${p}-${s}`] || 0;
                  const bg = score >= 15 ? "rgba(225,29,72,0.8)" : score >= 10 ? "rgba(245,158,11,0.75)" : score >= 5 ? "rgba(250,204,21,0.65)" : "rgba(16,185,129,0.55)";
                  return (
                    <div key={s} className="rounded-lg h-8 flex items-center justify-center text-[10px] font-bold text-black/70 hover:scale-105 transition-transform"
                      style={{ background: bg, opacity: n ? 1 : 0.28 }}>
                      {n > 0 ? faNum(n) : ""}
                    </div>
                  );
                })}
              </div>
            ))}
            <div className="flex justify-between text-[9px] text-[var(--muted)] pt-1 px-0.5">
              <span>شدت ۱</span><span>شدت ۵</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-[var(--border)]">
            {[
              { label: "حادثه", v: data.hse.incidents, c: C.rose },
              { label: "شبه‌حادثه", v: data.hse.nearMiss, c: C.amber },
              { label: "روز ازدست‌رفته", v: data.hse.lostDays, c: C.sky },
            ].map((x) => (
              <div key={x.label} className="text-center">
                <div className="text-lg font-black" style={{ color: x.c }}>{faNum(x.v)}</div>
                <div className="text-[9px] text-[var(--muted)]">{x.label}</div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      {/* row: CRM + activity */}
      <div className="grid lg:grid-cols-[380px_1fr] gap-6">
        <ChartCard title="تجربه مشتری (CRM)" sub="شاخص‌های وفاداری و رضایت">
          <div className="space-y-4">
            {[
              { icon: <HeartPulse size={16} />, label: "میانگین CSAT", v: data.crm.csat, unit: "٪", c: C.emerald },
              { icon: <Activity size={16} />, label: "میانگین NPS", v: data.crm.nps, unit: "", c: C.sky },
              { icon: <DynIcon name="Handshake" size={16} />, label: "مشتریان فعال", v: data.crm.customers, unit: "", c: GOLD },
              { icon: <BellRing size={16} />, label: "در معرض خطر", v: data.crm.atRisk, unit: "", c: C.rose },
            ].map((x) => (
              <div key={x.label} className="flex items-center gap-3 glass rounded-xl px-4 py-3">
                <span style={{ color: x.c }}>{x.icon}</span>
                <span className="text-xs flex-1">{x.label}</span>
                <span className="font-black text-lg" style={{ color: x.c }}>{faNum(x.v)}{x.unit}</span>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard title="آخرین رویدادهای سامانه" sub="Audit Trail — ردیابی کامل فعالیت کاربران">
          <div className="space-y-1 max-h-[280px] overflow-y-auto pl-1">
            {data.recentLogs.map((l) => (
              <div key={l.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[var(--surface)] transition-colors">
                <span className="w-7 h-7 rounded-full bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400 shrink-0">
                  <Clock size={13} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px]"><b className="text-gold-300">{l.userName}</b> — {l.action} در ماژول {l.module}</div>
                  {l.details && <div className="text-[10px] text-[var(--muted)] truncate">{l.details}</div>}
                </div>
                <span className="text-[9px] text-[var(--muted)] whitespace-nowrap">{l.at ? faDateTime(l.at) : "—"}</span>
              </div>
            ))}
            {data.recentLogs.length === 0 && <div className="text-xs text-[var(--muted)] py-8 text-center">رویدادی ثبت نشده است.</div>}
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
