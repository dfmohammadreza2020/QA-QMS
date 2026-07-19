CREATE TABLE "activity_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_name" text,
	"action" text NOT NULL,
	"module" text NOT NULL,
	"record_id" integer,
	"details" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audits" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"standard" text NOT NULL,
	"scope" text,
	"lead_auditor" text,
	"unit" text,
	"factory_id" integer,
	"audit_date" text,
	"findings" integer DEFAULT 0,
	"nc_count" integer DEFAULT 0,
	"score" integer DEFAULT 0,
	"status" text DEFAULT 'برنامه‌ریزی' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "calibrations" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"instrument" text NOT NULL,
	"factory_id" integer,
	"loc_unit" text,
	"last_date" text,
	"next_date" text,
	"interval_months" integer DEFAULT 12,
	"result" text DEFAULT 'تأیید',
	"agency" text,
	"certificate_no" text,
	"status" text DEFAULT 'معتبر' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "capas" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"source" text,
	"method" text,
	"root_cause" text,
	"action_plan" text,
	"responsible" text,
	"factory_id" integer,
	"open_date" text,
	"due_date" text,
	"effectiveness" integer DEFAULT 0,
	"status" text DEFAULT 'باز' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "complaints" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"customer_name" text NOT NULL,
	"product" text,
	"title" text NOT NULL,
	"severity" text DEFAULT 'متوسط',
	"received_date" text,
	"factory_id" integer,
	"root_cause" text,
	"resolution" text,
	"satisfaction" integer DEFAULT 3,
	"status" text DEFAULT 'ثبت شده' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "consumptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"material" text NOT NULL,
	"factory_id" integer,
	"period" text,
	"actual" real DEFAULT 0,
	"standard" real DEFAULT 0,
	"deviation" real DEFAULT 0,
	"deviation_pct" real DEFAULT 0,
	"cause" text,
	"action" text,
	"status" text DEFAULT 'نرمال',
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"contact" text,
	"phone" text,
	"email" text,
	"industry" text,
	"factory_id" integer,
	"score" integer DEFAULT 0,
	"nps" integer DEFAULT 0,
	"csat" integer DEFAULT 0,
	"status" text DEFAULT 'فعال' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"type" text NOT NULL,
	"revision" text DEFAULT '00' NOT NULL,
	"status" text DEFAULT 'تأیید شده' NOT NULL,
	"owner" text,
	"approver" text,
	"factory_id" integer,
	"issue_date" text,
	"review_date" text,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "factories" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"location" text,
	"manager" text,
	"phone" text,
	"status" text DEFAULT 'فعال' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hse_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"factory_id" integer,
	"event_date" text,
	"severity" text DEFAULT 'جزئی',
	"injured" integer DEFAULT 0,
	"lost_days" integer DEFAULT 0,
	"description" text,
	"action" text,
	"status" text DEFAULT 'گزارش شده' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kpi_values" (
	"id" serial PRIMARY KEY NOT NULL,
	"kpi_id" integer NOT NULL,
	"period" text NOT NULL,
	"value" real NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kpis" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"org_unit" text NOT NULL,
	"measure_unit" text,
	"target" real DEFAULT 0,
	"warning" real DEFAULT 0,
	"critical" real DEFAULT 0,
	"current" real DEFAULT 0,
	"direction" text DEFAULT 'بیشتر = بهتر',
	"frequency" text DEFAULT 'ماهانه',
	"owner" text,
	"formula" text,
	"factory_id" integer,
	"status" text DEFAULT 'فعال' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nonconformities" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"severity" text DEFAULT 'جزئی' NOT NULL,
	"source" text,
	"detected_date" text,
	"factory_id" integer,
	"owner" text,
	"root_cause" text,
	"correction" text,
	"status" text DEFAULT 'باز' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "risks" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"probability" integer DEFAULT 1 NOT NULL,
	"severity" integer DEFAULT 1 NOT NULL,
	"rpn" integer DEFAULT 1 NOT NULL,
	"level" text DEFAULT 'کم' NOT NULL,
	"mitigation" text,
	"owner" text,
	"factory_id" integer,
	"review_date" text,
	"status" text DEFAULT 'باز' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"name" text NOT NULL,
	"role" text DEFAULT 'کارشناس' NOT NULL,
	"email" text,
	"phone" text,
	"factory_id" integer,
	"status" text DEFAULT 'فعال' NOT NULL,
	"last_login_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
