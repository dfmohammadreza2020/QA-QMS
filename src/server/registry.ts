// Server-side data registry: maps module keys to Drizzle tables and applies
// computed-field logic before persistence.
import { db } from "@/db";
import {
  factories, users, documents, audits, nonconformities, capas, risks,
  hseEvents, customers, complaints, kpis, kpiValues, calibrations,
  consumptions, activityLogs, settings,
} from "@/db/schema";
import { getTableConfig } from "drizzle-orm/pg-core";
import { hashPassword } from "@/lib/auth";

type Row = Record<string, unknown>;

interface RegistryEntry {
  table: never;
  label: string;
  beforeSave?: (data: Row, isNew: boolean) => Row;
  afterRead?: (rows: Row[]) => Row[];
  readOnly?: boolean;
}

function riskCompute(d: Row): Row {
  const p = Number(d.probability) || 1;
  const s = Number(d.severity) || 1;
  const rpn = Math.min(25, Math.max(1, p * s));
  d.rpn = rpn;
  d.level = rpn >= 15 ? "بحرانی" : rpn >= 10 ? "زیاد" : rpn >= 5 ? "متوسط" : "کم";
  return d;
}

function consumptionCompute(d: Row): Row {
  const actual = Number(d.actual) || 0;
  const standard = Number(d.standard) || 0;
  const dev = Math.round((actual - standard) * 100) / 100;
  const pct = standard === 0 ? 0 : Math.round(((actual - standard) / standard) * 1000) / 10;
  d.deviation = dev;
  d.deviationPct = pct;
  const abs = Math.abs(pct);
  d.status = abs > 10 ? "بحرانی" : abs > 5 ? "هشدار" : "نرمال";
  return d;
}

export const registry: Record<string, RegistryEntry> = {
  factories: { table: factories as never, label: "کارخانه‌ها" },
  documents: { table: documents as never, label: "کنترل مستندات" },
  audits: { table: audits as never, label: "ممیزی‌ها" },
  nonconformities: { table: nonconformities as never, label: "عدم‌انطباق‌ها" },
  capas: { table: capas as never, label: "CAPA" },
  risks: { table: risks as never, label: "ریسک", beforeSave: riskCompute },
  hseEvents: { table: hseEvents as never, label: "HSE" },
  customers: { table: customers as never, label: "مشتریان" },
  complaints: { table: complaints as never, label: "شکایات" },
  kpis: { table: kpis as never, label: "شاخص‌ها" },
  kpiValues: { table: kpiValues as never, label: "مقادیر شاخص" },
  calibrations: { table: calibrations as never, label: "کالیبراسیون" },
  consumptions: { table: consumptions as never, label: "انحراف مصرف", beforeSave: consumptionCompute },
  activityLogs: { table: activityLogs as never, label: "لاگ فعالیت", readOnly: true },
  settings: { table: settings as never, label: "تنظیمات", readOnly: true },
  users: {
    table: users as never, label: "کاربران",
    beforeSave: (d) => {
      if (d.password && String(d.password).trim().length > 0) {
        d.passwordHash = hashPassword(String(d.password));
      }
      delete d.password;
      return d;
    },
    afterRead: (rows) => rows.map((r) => { const c = { ...r }; delete c.passwordHash; return c; }),
  },
};

export async function readAll<T = Row>(key: string): Promise<T[]> {
  const entry = registry[key];
  if (!entry) throw new Error(`unknown module: ${key}`);
  const table = entry.table as typeof factories;
  const rows = (await db.select().from(table)) as unknown as Row[];
  return (entry.afterRead ? entry.afterRead(rows) : rows) as T[];
}

export function allTables() {
  return { factories, users, documents, audits, nonconformities, capas, risks, hseEvents, customers, complaints, kpis, kpiValues, calibrations, consumptions, activityLogs, settings };
}

export { getTableConfig };
