// ---------------------------------------------------------------------------
// BasparFoam Gharb – Enterprise Quality Management System (QMS)
// Database schema (PostgreSQL / Drizzle ORM)
// Modules: Factories, Users, Documents, Audits, NC, CAPA, Risks, HSE,
//          CRM (Customers/Complaints), KPIs, Calibration, Consumption
//          Deviation, Activity Log (Audit Trail), Settings
// ---------------------------------------------------------------------------
import { pgTable, serial, text, integer, real, timestamp } from "drizzle-orm/pg-core";

// --- Organization structure -------------------------------------------------
export const factories = pgTable("factories", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  location: text("location"),
  manager: text("manager"),
  phone: text("phone"),
  status: text("status").notNull().default("فعال"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- Users & security -------------------------------------------------------
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("کارشناس"),
  email: text("email"),
  phone: text("phone"),
  factoryId: integer("factory_id"),
  status: text("status").notNull().default("فعال"),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const activityLogs = pgTable("activity_logs", {
  id: serial("id").primaryKey(),
  userName: text("user_name"),
  action: text("action").notNull(), // ورود | ایجاد | ویرایش | حذف | خروجی‌گیری | پشتیبان‌گیری
  module: text("module").notNull(),
  recordId: integer("record_id"),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- Document control (ISO 9001 clause 7.5) ---------------------------------
export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  title: text("title").notNull(),
  type: text("type").notNull(), // سیاست‌نامه | روش اجرایی | دستورالعمل | فرم | استاندارد
  revision: text("revision").notNull().default("00"),
  status: text("status").notNull().default("تأیید شده"),
  owner: text("owner"),
  approver: text("approver"),
  factoryId: integer("factory_id"),
  issueDate: text("issue_date"),
  reviewDate: text("review_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- Audits (ISO 19011) ------------------------------------------------------
export const audits = pgTable("audits", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  title: text("title").notNull(),
  standard: text("standard").notNull(),
  scope: text("scope"),
  leadAuditor: text("lead_auditor"),
  unit: text("unit"),
  factoryId: integer("factory_id"),
  auditDate: text("audit_date"),
  findings: integer("findings").default(0),
  ncCount: integer("nc_count").default(0),
  score: integer("score").default(0),
  status: text("status").notNull().default("برنامه‌ریزی"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- Nonconformities ---------------------------------------------------------
export const nonconformities = pgTable("nonconformities", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  severity: text("severity").notNull().default("جزئی"),
  source: text("source"),
  detectedDate: text("detected_date"),
  factoryId: integer("factory_id"),
  owner: text("owner"),
  rootCause: text("root_cause"),
  correction: text("correction"),
  status: text("status").notNull().default("باز"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- CAPA (Corrective / Preventive Actions) ----------------------------------
export const capas = pgTable("capas", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  type: text("type").notNull(), // اقدام اصلاحی | اقدام پیشگیرانه
  title: text("title").notNull(),
  source: text("source"),
  method: text("method"), // 5Why | Fishbone | 8D | FMEA | FTA | Pareto
  rootCause: text("root_cause"),
  actionPlan: text("action_plan"),
  responsible: text("responsible"),
  factoryId: integer("factory_id"),
  openDate: text("open_date"),
  dueDate: text("due_date"),
  effectiveness: integer("effectiveness").default(0),
  status: text("status").notNull().default("باز"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- Risk register (ISO 31000) ----------------------------------------------
export const risks = pgTable("risks", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  probability: integer("probability").notNull().default(1),
  severity: integer("severity").notNull().default(1),
  rpn: integer("rpn").notNull().default(1),
  level: text("level").notNull().default("کم"),
  mitigation: text("mitigation"),
  owner: text("owner"),
  factoryId: integer("factory_id"),
  reviewDate: text("review_date"),
  status: text("status").notNull().default("باز"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- HSE events (ISO 14001 / ISO 45001) --------------------------------------
export const hseEvents = pgTable("hse_events", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  type: text("type").notNull(), // حادثه | شبه حادثه | رفتار ناایمن | شرایط ناایمن | ...
  title: text("title").notNull(),
  factoryId: integer("factory_id"),
  eventDate: text("event_date"),
  severity: text("severity").default("جزئی"),
  injured: integer("injured").default(0),
  lostDays: integer("lost_days").default(0),
  description: text("description"),
  action: text("action"),
  status: text("status").notNull().default("گزارش شده"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- CRM ---------------------------------------------------------------------
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  contact: text("contact"),
  phone: text("phone"),
  email: text("email"),
  industry: text("industry"),
  factoryId: integer("factory_id"),
  score: integer("score").default(0),
  nps: integer("nps").default(0),
  csat: integer("csat").default(0),
  status: text("status").notNull().default("فعال"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- Customer complaints (ISO 10002) ------------------------------------------
export const complaints = pgTable("complaints", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  customerName: text("customer_name").notNull(),
  product: text("product"),
  title: text("title").notNull(),
  severity: text("severity").default("متوسط"),
  receivedDate: text("received_date"),
  factoryId: integer("factory_id"),
  rootCause: text("root_cause"),
  resolution: text("resolution"),
  satisfaction: integer("satisfaction").default(3),
  status: text("status").notNull().default("ثبت شده"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- KPIs (all organizational units) ------------------------------------------
export const kpis = pgTable("kpis", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  orgUnit: text("org_unit").notNull(), // تولید | کنترل کیفیت | تضمین کیفیت | HSE | ...
  measureUnit: text("measure_unit"),
  target: real("target").default(0),
  warning: real("warning").default(0),
  critical: real("critical").default(0),
  current: real("current").default(0),
  direction: text("direction").default("بیشتر = بهتر"),
  frequency: text("frequency").default("ماهانه"),
  owner: text("owner"),
  formula: text("formula"),
  factoryId: integer("factory_id"),
  status: text("status").notNull().default("فعال"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const kpiValues = pgTable("kpi_values", {
  id: serial("id").primaryKey(),
  kpiId: integer("kpi_id").notNull(),
  period: text("period").notNull(),
  value: real("value").notNull(),
});

// --- Calibration ---------------------------------------------------------------
export const calibrations = pgTable("calibrations", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  instrument: text("instrument").notNull(),
  factoryId: integer("factory_id"),
  locUnit: text("loc_unit"),
  lastDate: text("last_date"),
  nextDate: text("next_date"),
  intervalMonths: integer("interval_months").default(12),
  result: text("result").default("تأیید"),
  agency: text("agency"),
  certificateNo: text("certificate_no"),
  status: text("status").notNull().default("معتبر"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- Material consumption deviation ---------------------------------------------
export const consumptions = pgTable("consumptions", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  material: text("material").notNull(),
  factoryId: integer("factory_id"),
  period: text("period"),
  actual: real("actual").default(0),
  standard: real("standard").default(0),
  deviation: real("deviation").default(0),
  deviationPct: real("deviation_pct").default(0),
  cause: text("cause"),
  action: text("action"),
  status: text("status").default("نرمال"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- System settings (key / value) ------------------------------------------------
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value"),
});
