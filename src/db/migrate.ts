// ---------------------------------------------------------------------------
// Auto-bootstrap DDL — idempotent CREATE TABLE IF NOT EXISTS for every table.
// This makes the app self-deployable on ANY fresh PostgreSQL (local server,
// Vercel, Docker, GitHub clone …) with zero manual migration steps.
// ---------------------------------------------------------------------------
import { execRaw } from "@/db";

const DDL = `
CREATE TABLE IF NOT EXISTS factories (
  id serial PRIMARY KEY,
  code text NOT NULL,
  name text NOT NULL,
  location text,
  manager text,
  phone text,
  status text NOT NULL DEFAULT 'فعال',
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  name text NOT NULL,
  role text NOT NULL DEFAULT 'کارشناس',
  email text,
  phone text,
  factory_id integer,
  status text NOT NULL DEFAULT 'فعال',
  last_login_at timestamp,
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id serial PRIMARY KEY,
  user_name text,
  action text NOT NULL,
  module text NOT NULL,
  record_id integer,
  details text,
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id serial PRIMARY KEY,
  code text NOT NULL,
  title text NOT NULL,
  type text NOT NULL,
  revision text NOT NULL DEFAULT '00',
  status text NOT NULL DEFAULT 'تأیید شده',
  owner text,
  approver text,
  factory_id integer,
  issue_date text,
  review_date text,
  notes text,
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS audits (
  id serial PRIMARY KEY,
  code text NOT NULL,
  title text NOT NULL,
  standard text NOT NULL,
  scope text,
  lead_auditor text,
  unit text,
  factory_id integer,
  audit_date text,
  findings integer DEFAULT 0,
  nc_count integer DEFAULT 0,
  score integer DEFAULT 0,
  status text NOT NULL DEFAULT 'برنامه‌ریزی',
  notes text,
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS nonconformities (
  id serial PRIMARY KEY,
  code text NOT NULL,
  title text NOT NULL,
  category text NOT NULL,
  severity text NOT NULL DEFAULT 'جزئی',
  source text,
  detected_date text,
  factory_id integer,
  owner text,
  root_cause text,
  correction text,
  status text NOT NULL DEFAULT 'باز',
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS capas (
  id serial PRIMARY KEY,
  code text NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  source text,
  method text,
  root_cause text,
  action_plan text,
  responsible text,
  factory_id integer,
  open_date text,
  due_date text,
  effectiveness integer DEFAULT 0,
  status text NOT NULL DEFAULT 'باز',
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS risks (
  id serial PRIMARY KEY,
  code text NOT NULL,
  title text NOT NULL,
  category text NOT NULL,
  probability integer NOT NULL DEFAULT 1,
  severity integer NOT NULL DEFAULT 1,
  rpn integer NOT NULL DEFAULT 1,
  level text NOT NULL DEFAULT 'کم',
  mitigation text,
  owner text,
  factory_id integer,
  review_date text,
  status text NOT NULL DEFAULT 'باز',
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS hse_events (
  id serial PRIMARY KEY,
  code text NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  factory_id integer,
  event_date text,
  severity text DEFAULT 'جزئی',
  injured integer DEFAULT 0,
  lost_days integer DEFAULT 0,
  description text,
  action text,
  status text NOT NULL DEFAULT 'گزارش شده',
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
  id serial PRIMARY KEY,
  code text NOT NULL,
  name text NOT NULL,
  contact text,
  phone text,
  email text,
  industry text,
  factory_id integer,
  score integer DEFAULT 0,
  nps integer DEFAULT 0,
  csat integer DEFAULT 0,
  status text NOT NULL DEFAULT 'فعال',
  notes text,
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS complaints (
  id serial PRIMARY KEY,
  code text NOT NULL,
  customer_name text NOT NULL,
  product text,
  title text NOT NULL,
  severity text DEFAULT 'متوسط',
  received_date text,
  factory_id integer,
  root_cause text,
  resolution text,
  satisfaction integer DEFAULT 3,
  status text NOT NULL DEFAULT 'ثبت شده',
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS kpis (
  id serial PRIMARY KEY,
  code text NOT NULL,
  name text NOT NULL,
  org_unit text NOT NULL,
  measure_unit text,
  target real DEFAULT 0,
  warning real DEFAULT 0,
  critical real DEFAULT 0,
  current real DEFAULT 0,
  direction text DEFAULT 'بیشتر = بهتر',
  frequency text DEFAULT 'ماهانه',
  owner text,
  formula text,
  factory_id integer,
  status text NOT NULL DEFAULT 'فعال',
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS kpi_values (
  id serial PRIMARY KEY,
  kpi_id integer NOT NULL,
  period text NOT NULL,
  value real NOT NULL
);

CREATE TABLE IF NOT EXISTS calibrations (
  id serial PRIMARY KEY,
  code text NOT NULL,
  instrument text NOT NULL,
  factory_id integer,
  loc_unit text,
  last_date text,
  next_date text,
  interval_months integer DEFAULT 12,
  result text DEFAULT 'تأیید',
  agency text,
  certificate_no text,
  status text NOT NULL DEFAULT 'معتبر',
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS consumptions (
  id serial PRIMARY KEY,
  code text NOT NULL,
  material text NOT NULL,
  factory_id integer,
  period text,
  actual real DEFAULT 0,
  standard real DEFAULT 0,
  deviation real DEFAULT 0,
  deviation_pct real DEFAULT 0,
  cause text,
  action text,
  status text DEFAULT 'نرمال',
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value text
);
`;

let schemaReady = false;

export async function ensureSchema(): Promise<void> {
  if (schemaReady) return;
  await execRaw(DDL);
  schemaReady = true;
}
