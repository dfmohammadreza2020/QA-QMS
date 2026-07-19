// ---------------------------------------------------------------------------
// Dynamic module registry — every table/form/column is driven by this config.
// Nothing is hard-coded in pages; admins can extend rows at runtime.
// ---------------------------------------------------------------------------

export type FieldType = "text" | "textarea" | "number" | "date" | "select" | "factory" | "password" | "computed";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  required?: boolean;
  hideInForm?: boolean;
  hideInTable?: boolean;
  placeholder?: string;
  colors?: Record<string, string>; // value -> badge classes
}

export interface ModuleDef {
  key: string;
  title: string;
  singular: string;
  description: string;
  icon: string;
  fields: FieldDef[];
}

const C = {
  ok: "text-emerald-300 bg-emerald-500/10 border-emerald-500/30",
  warn: "text-amber-300 bg-amber-500/10 border-amber-500/30",
  bad: "text-rose-300 bg-rose-500/10 border-rose-500/30",
  info: "text-sky-300 bg-sky-500/10 border-sky-500/30",
  gold: "text-yellow-200 bg-yellow-500/10 border-yellow-500/30",
  mute: "text-zinc-300 bg-zinc-500/10 border-zinc-500/30",
  violet: "text-violet-300 bg-violet-500/10 border-violet-500/30",
};

export const riskLevelColors: Record<string, string> = {
  "کم": C.ok, "متوسط": C.warn, "زیاد": C.violet, "بحرانی": C.bad,
};

export const STANDARDS = [
  "ISO 9001:2015", "ISO 14001:2015", "ISO 45001:2018", "ISO 10002", "ISO 31000",
  "ISO 19011", "ISO 10015", "ISO 55001", "IATF 16949",
];

export const ORG_UNITS = [
  "تولید", "کنترل کیفیت", "تضمین کیفیت", "HSE", "انبار", "نگهداری و تعمیرات",
  "حراست", "منابع انسانی", "خرید", "فروش", "برنامه‌ریزی", "مالی",
  "تحقیق و توسعه", "فناوری اطلاعات",
];

export const USER_ROLES = ["ادمین", "مدیرعامل", "مدیر کارخانه", "مدیر واحد", "کارشناس", "اپراتور", "بازرس", "مهمان"];

export const modules: Record<string, ModuleDef> = {
  // ------------------------------------------------------------- Factories
  factories: {
    key: "factories", title: "ساختار کارخانه‌ها", singular: "کارخانه / دفتر", icon: "Factory",
    description: "تعریف دفتر مرکزی و کارخانه‌های ۱ تا ۶؛ تمام رکوردها بر اساس سایت قابل فیلتر هستند.",
    fields: [
      { key: "code", label: "کد", type: "text", required: true },
      { key: "name", label: "نام سایت", type: "text", required: true },
      { key: "location", label: "موقعیت", type: "text" },
      { key: "manager", label: "مدیر سایت", type: "text" },
      { key: "phone", label: "تلفن", type: "text" },
      { key: "status", label: "وضعیت", type: "select", options: ["فعال", "غیرفعال"], colors: { "فعال": C.ok, "غیرفعال": C.mute } },
    ],
  },
  // ------------------------------------------------------------- Users
  users: {
    key: "users", title: "مدیریت کاربران", singular: "کاربر", icon: "Users",
    description: "تعریف کاربران، نقش‌ها و تخصیص سایت؛ سطح دسترسی مبتنی بر نقش (RBAC).",
    fields: [
      { key: "name", label: "نام و نام خانوادگی", type: "text", required: true },
      { key: "username", label: "نام کاربری", type: "text", required: true },
      { key: "password", label: "رمز عبور (در ویرایش: خالی = بدون تغییر)", type: "password", hideInTable: true },
      { key: "role", label: "نقش سازمانی", type: "select", options: USER_ROLES, required: true, colors: { "ادمین": C.gold, "مدیرعامل": C.violet, "مدیر کارخانه": C.info, "مدیر واحد": C.info, "کارشناس": C.ok, "اپراتور": C.mute, "بازرس": C.warn, "مهمان": C.mute } },
      { key: "email", label: "ایمیل", type: "text" },
      { key: "phone", label: "تلفن", type: "text" },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "status", label: "وضعیت", type: "select", options: ["فعال", "غیرفعال"], colors: { "فعال": C.ok, "غیرفعال": C.bad } },
    ],
  },
  // ------------------------------------------------------------- Documents
  documents: {
    key: "documents", title: "کنترل مستندات", singular: "سند", icon: "FileText",
    description: "کنترل مستندات، نسخه‌بندی، چرخه تأیید و بازنگری مطابق بند ۷.۵ ایزو ۹۰۰۱.",
    fields: [
      { key: "code", label: "کد سند", type: "text", required: true },
      { key: "title", label: "عنوان سند", type: "text", required: true },
      { key: "type", label: "نوع سند", type: "select", options: ["سیاست‌نامه", "روش اجرایی", "دستورالعمل کار", "فرم", "استاندارد", "نقشه فنی"], required: true, colors: { "سیاست‌نامه": C.gold, "روش اجرایی": C.info, "دستورالعمل کار": C.violet, "فرم": C.mute, "استاندارد": C.warn, "نقشه فنی": C.ok } },
      { key: "revision", label: "شماره نسخه", type: "text" },
      { key: "status", label: "وضعیت", type: "select", options: ["پیش‌نویس", "در چرخه تأیید", "تأیید شده", "در حال بازنگری", "منسوخ"], colors: { "پیش‌نویس": C.mute, "در چرخه تأیید": C.info, "تأیید شده": C.ok, "در حال بازنگری": C.warn, "منسوخ": C.bad } },
      { key: "owner", label: "مسئول سند", type: "text" },
      { key: "approver", label: "تأییدکننده", type: "text" },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "issueDate", label: "تاریخ صدور", type: "date" },
      { key: "reviewDate", label: "تاریخ بازنگری", type: "date" },
      { key: "notes", label: "شرح تغییرات", type: "textarea", hideInTable: true },
    ],
  },
  // ------------------------------------------------------------- Audits
  audits: {
    key: "audits", title: "ممیزی‌ها", singular: "ممیزی", icon: "ClipboardCheck",
    description: "برنامه و سوابق ممیزی داخلی/خارجی بر اساس ایزو ۱۹۰۱۱ و استانداردهای سازمان.",
    fields: [
      { key: "code", label: "کد ممیزی", type: "text", required: true },
      { key: "title", label: "عنوان", type: "text", required: true },
      { key: "standard", label: "استاندارد مرجع", type: "select", options: STANDARDS, required: true },
      { key: "scope", label: "دامنه ممیزی", type: "text" },
      { key: "leadAuditor", label: "سرممیز", type: "text" },
      { key: "unit", label: "واحد ممیزی‌شده", type: "text" },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "auditDate", label: "تاریخ ممیزی", type: "date" },
      { key: "findings", label: "تعداد یافته", type: "number" },
      { key: "ncCount", label: "عدم‌انطباق", type: "number" },
      { key: "score", label: "امتیاز (٪)", type: "number" },
      { key: "status", label: "وضعیت", type: "select", options: ["برنامه‌ریزی", "در حال اجرا", "گزارش صادر شده", "بسته"], colors: { "برنامه‌ریزی": C.mute, "در حال اجرا": C.info, "گزارش صادر شده": C.warn, "بسته": C.ok } },
    ],
  },
  // ------------------------------------------------------------- NC
  nonconformities: {
    key: "nonconformities", title: "مدیریت عدم‌انطباق", singular: "عدم‌انطباق", icon: "AlertOctagon",
    description: "شناسایی، کنترل و تحلیل علت ریشه‌ای عدم‌انطباق‌ها (Fishbone / 5Why / 8D / FMEA).",
    fields: [
      { key: "code", label: "کد", type: "text", required: true },
      { key: "title", label: "عنوان", type: "text", required: true },
      { key: "category", label: "طبقه‌بندی", type: "select", options: ["مواد اولیه", "فرآیند تولید", "نیروی انسانی", "تجهیزات", "بسته‌بندی", "نگهداشت و انبار", "آزمون و بازرسی"], required: true },
      { key: "severity", label: "اهمیت", type: "select", options: ["جزئی", "قابل توجه", "مهم", "بحرانی"], colors: { "جزئی": C.ok, "قابل توجه": C.info, "مهم": C.warn, "بحرانی": C.bad } },
      { key: "source", label: "منبع شناسایی", type: "select", options: ["بازرسی خط", "ممیزی داخلی", "ممیزی خارجی", "شکایت مشتری", "آزمون QC", "بازنگری مدیریت"] },
      { key: "detectedDate", label: "تاریخ شناسایی", type: "date" },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "owner", label: "مسئول رسیدگی", type: "text" },
      { key: "rootCause", label: "علت ریشه‌ای", type: "textarea", hideInTable: true },
      { key: "correction", label: "اصلاح انجام‌شده", type: "textarea", hideInTable: true },
      { key: "status", label: "وضعیت", type: "select", options: ["باز", "در حال بررسی", "اقدام اصلاحی", "بسته"], colors: { "باز": C.bad, "در حال بررسی": C.warn, "اقدام اصلاحی": C.info, "بسته": C.ok } },
    ],
  },
  // ------------------------------------------------------------- CAPA
  capas: {
    key: "capas", title: "اقدامات اصلاحی و پیشگیرانه (CAPA)", singular: "اقدام", icon: "Wrench",
    description: "ثبت، پیگیری و ارزیابی اثربخشی CAPA بر اساس روش‌های 8D / 5Why / FMEA.",
    fields: [
      { key: "code", label: "کد CAPA", type: "text", required: true },
      { key: "type", label: "نوع اقدام", type: "select", options: ["اقدام اصلاحی", "اقدام پیشگیرانه"], required: true, colors: { "اقدام اصلاحی": C.warn, "اقدام پیشگیرانه": C.info } },
      { key: "title", label: "عنوان", type: "text", required: true },
      { key: "source", label: "منبع", type: "select", options: ["ممیزی داخلی", "ممیزی خارجی", "شکایت مشتری", "عدم‌انطباق", "بازنگری مدیریت", "تحلیل ریسک"] },
      { key: "method", label: "روش تحلیل", type: "select", options: ["5Why", "Fishbone", "8D", "FMEA", "FTA", "Pareto"] },
      { key: "rootCause", label: "علت ریشه‌ای", type: "textarea", hideInTable: true },
      { key: "actionPlan", label: "برنامه اقدام", type: "textarea", hideInTable: true },
      { key: "responsible", label: "مسئول اقدام", type: "text" },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "openDate", label: "تاریخ باز شدن", type: "date" },
      { key: "dueDate", label: "مهلت اقدام", type: "date" },
      { key: "effectiveness", label: "اثربخشی (٪)", type: "number" },
      { key: "status", label: "وضعیت", type: "select", options: ["باز", "در حال اقدام", "منتظر تأیید اثربخشی", "بسته", "معوق"], colors: { "باز": C.warn, "در حال اقدام": C.info, "منتظر تأیید اثربخشی": C.violet, "بسته": C.ok, "معوق": C.bad } },
    ],
  },
  // ------------------------------------------------------------- Risks
  risks: {
    key: "risks", title: "ارزیابی و مدیریت ریسک", singular: "ریسک", icon: "ShieldAlert",
    description: "ریسک‌نگاشت سازمانی بر اساس ایزو ۳۱۰۰۰ با ماتریس احتمال × شدت و محاسبه خودکار RPN.",
    fields: [
      { key: "code", label: "کد ریسک", type: "text", required: true },
      { key: "title", label: "عنوان ریسک", type: "text", required: true },
      { key: "category", label: "حوزه", type: "select", options: ["فرآیندی", "کیفیت", "HSE", "محیط زیست", "تجهیزات", "منابع انسانی", "تأمین‌کنندگان", "مشتریان", "پروژه", "مالی"], required: true },
      { key: "probability", label: "احتمال (۱ تا ۵)", type: "number", required: true },
      { key: "severity", label: "شدت (۱ تا ۵)", type: "number", required: true },
      { key: "rpn", label: "امتیاز ریسک (RPN)", type: "computed", hideInForm: true },
      { key: "level", label: "سطح ریسک", type: "computed", hideInForm: true, colors: riskLevelColors },
      { key: "mitigation", label: "کنترل‌ها / اقدام کاهشی", type: "textarea", hideInTable: true },
      { key: "owner", label: "مالک ریسک", type: "text" },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "reviewDate", label: "تاریخ بازنگری", type: "date" },
      { key: "status", label: "وضعیت", type: "select", options: ["باز", "در حال کاهش", "کنترل‌شده", "بسته"], colors: { "باز": C.bad, "در حال کاهش": C.warn, "کنترل‌شده": C.info, "بسته": C.ok } },
    ],
  },
  // ------------------------------------------------------------- HSE
  hseEvents: {
    key: "hseEvents", title: "رویدادهای HSE", singular: "رویداد", icon: "HardHat",
    description: "حوادث، شبه‌حوادث، رفتارها و شرایط ناایمن، JSA، PTW و بازرسی‌های HSE (ایزو ۱۴۰۰۱ / ۴۵۰۰۱).",
    fields: [
      { key: "code", label: "کد رویداد", type: "text", required: true },
      { key: "type", label: "نوع رویداد", type: "select", options: ["حادثه", "شبه حادثه (Near Miss)", "رفتار ناایمن", "شرایط ناایمن", "بازرسی HSE", "آموزش HSE", "ارزیابی JSA", "مجوز کار (PTW)"], required: true, colors: { "حادثه": C.bad, "شبه حادثه (Near Miss)": C.warn, "رفتار ناایمن": C.violet, "شرایط ناایمن": C.violet, "بازرسی HSE": C.info, "آموزش HSE": C.ok, "ارزیابی JSA": C.info, "مجوز کار (PTW)": C.gold } },
      { key: "title", label: "عنوان", type: "text", required: true },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "eventDate", label: "تاریخ رویداد", type: "date" },
      { key: "severity", label: "شدت", type: "select", options: ["جزئی", "متوسط", "شدید", "فاجعه‌بار"], colors: { "جزئی": C.ok, "متوسط": C.warn, "شدید": C.bad, "فاجعه‌بار": C.bad } },
      { key: "injured", label: "تعداد مصدوم", type: "number" },
      { key: "lostDays", label: "روز ازدست‌رفته", type: "number" },
      { key: "description", label: "شرح رویداد", type: "textarea", hideInTable: true },
      { key: "action", label: "اقدام انجام‌شده", type: "textarea", hideInTable: true },
      { key: "status", label: "وضعیت", type: "select", options: ["گزارش شده", "در حال بررسی", "اقدام اصلاحی", "بسته"], colors: { "گزارش شده": C.warn, "در حال بررسی": C.info, "اقدام اصلاحی": C.violet, "بسته": C.ok } },
    ],
  },
  // ------------------------------------------------------------- Customers
  customers: {
    key: "customers", title: "مدیریت مشتریان (CRM)", singular: "مشتری", icon: "Handshake",
    description: "پرونده مشتریان، امتیاز وفاداری و شاخص‌های NPS / CSAT / CES.",
    fields: [
      { key: "code", label: "کد مشتری", type: "text", required: true },
      { key: "name", label: "نام مشتری / شرکت", type: "text", required: true },
      { key: "contact", label: "شخص رابط", type: "text" },
      { key: "phone", label: "تلفن", type: "text" },
      { key: "email", label: "ایمیل", type: "text" },
      { key: "industry", label: "صنعت", type: "select", options: ["خودروسازی", "بسته‌بندی", "ساختمان", "تولیدی", "بازرگانی", "لوازم خانگی"] },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "score", label: "امتیاز مشتری (۱۰۰)", type: "number" },
      { key: "nps", label: "NPS", type: "number" },
      { key: "csat", label: "CSAT (٪)", type: "number" },
      { key: "status", label: "وضعیت", type: "select", options: ["فعال", "در معرض خطر", "غیرفعال"], colors: { "فعال": C.ok, "در معرض خطر": C.warn, "غیرفعال": C.mute } },
      { key: "notes", label: "سوابق و یادداشت", type: "textarea", hideInTable: true },
    ],
  },
  // ------------------------------------------------------------- Complaints
  complaints: {
    key: "complaints", title: "شکایات مشتریان", singular: "شکایت", icon: "MessageSquareWarning",
    description: "رسیدگی به شکایات مطابق ایزو ۱۰۰۲ با ریشه‌یابی و ارزیابی رضایت پس از رسیدگی.",
    fields: [
      { key: "code", label: "کد شکایت", type: "text", required: true },
      { key: "customerName", label: "مشتری", type: "text", required: true },
      { key: "product", label: "محصول", type: "text" },
      { key: "title", label: "موضوع شکایت", type: "text", required: true },
      { key: "severity", label: "اهمیت", type: "select", options: ["کم", "متوسط", "زیاد"], colors: { "کم": C.ok, "متوسط": C.warn, "زیاد": C.bad } },
      { key: "receivedDate", label: "تاریخ دریافت", type: "date" },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "rootCause", label: "علت ریشه‌ای", type: "textarea", hideInTable: true },
      { key: "resolution", label: "اقدام / پاسخ", type: "textarea", hideInTable: true },
      { key: "satisfaction", label: "رضایت پس از رسیدگی (۱-۵)", type: "number" },
      { key: "status", label: "وضعیت", type: "select", options: ["ثبت شده", "در حال رسیدگی", "پاسخ داده شده", "بسته"], colors: { "ثبت شده": C.warn, "در حال رسیدگی": C.info, "پاسخ داده شده": C.violet, "بسته": C.ok } },
    ],
  },
  // ------------------------------------------------------------- KPIs
  kpis: {
    key: "kpis", title: "شاخص‌های کلیدی عملکرد واحدها", singular: "شاخص", icon: "Gauge",
    description: "تعریف شاخص برای ۱۴ واحد سازمانی با هدف، آستانه هشدار/بحرانی، فرمول اختصاصی و روند.",
    fields: [
      { key: "code", label: "کد شاخص", type: "text", required: true },
      { key: "name", label: "نام شاخص", type: "text", required: true },
      { key: "orgUnit", label: "واحد سازمانی", type: "select", options: ORG_UNITS, required: true },
      { key: "measureUnit", label: "واحد اندازه‌گیری", type: "text", placeholder: "٪ / عدد / روز" },
      { key: "target", label: "هدف", type: "number" },
      { key: "warning", label: "حد هشدار", type: "number" },
      { key: "critical", label: "حد بحرانی", type: "number" },
      { key: "current", label: "مقدار فعلی", type: "number" },
      { key: "direction", label: "جهت مطلوب", type: "select", options: ["بیشتر = بهتر", "کمتر = بهتر"] },
      { key: "frequency", label: "دوره اندازه‌گیری", type: "select", options: ["هفتگی", "ماهانه", "فصلی", "سالانه"] },
      { key: "owner", label: "مسئول شاخص", type: "text" },
      { key: "formula", label: "فرمول محاسبه", type: "text", hideInTable: true },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "status", label: "وضعیت", type: "select", options: ["فعال", "غیرفعال"], colors: { "فعال": C.ok, "غیرفعال": C.mute } },
    ],
  },
  // ------------------------------------------------------------- Calibration
  calibrations: {
    key: "calibrations", title: "کالیبراسیون تجهیزات", singular: "کالیبراسیون", icon: "Ruler",
    description: "پایش تجهیزات اندازه‌گیری، دوره‌های کالیبراسیون و هشدار سررسید (بند ۷.۱.۵ ایزو ۹۰۰۱).",
    fields: [
      { key: "code", label: "کد", type: "text", required: true },
      { key: "instrument", label: "نام دستگاه / ابزار", type: "text", required: true },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "locUnit", label: "محل استقرار", type: "text" },
      { key: "lastDate", label: "آخرین کالیبراسیون", type: "date" },
      { key: "nextDate", label: "سررسید بعدی", type: "date" },
      { key: "intervalMonths", label: "دوره (ماه)", type: "number" },
      { key: "result", label: "نتیجه", type: "select", options: ["تأیید", "مشروط", "رد"], colors: { "تأیید": C.ok, "مشروط": C.warn, "رد": C.bad } },
      { key: "agency", label: "مرجع کالیبراسیون", type: "text" },
      { key: "certificateNo", label: "شماره گواهی", type: "text" },
      { key: "status", label: "وضعیت", type: "select", options: ["معتبر", "نزدیک سررسید", "سررسید گذشته"], colors: { "معتبر": C.ok, "نزدیک سررسید": C.warn, "سررسید گذشته": C.bad } },
    ],
  },
  // ------------------------------------------------------------- Consumption deviation
  consumptions: {
    key: "consumptions", title: "انحراف مصرف مواد", singular: "رکورد انحراف", icon: "Scale",
    description: "مقایسه مصرف واقعی و استاندارد مواد اولیه، محاسبه خودکار انحراف و درصد انحراف.",
    fields: [
      { key: "code", label: "کد", type: "text", required: true },
      { key: "material", label: "ماده اولیه / کالا", type: "text", required: true },
      { key: "factoryId", label: "سایت", type: "factory" },
      { key: "period", label: "دوره", type: "text", placeholder: "مهر ۱۴۰۳" },
      { key: "actual", label: "مصرف واقعی (کیلوگرم)", type: "number", required: true },
      { key: "standard", label: "مصرف استاندارد", type: "number", required: true },
      { key: "deviation", label: "انحراف", type: "computed", hideInForm: true },
      { key: "deviationPct", label: "٪ انحراف", type: "computed", hideInForm: true },
      { key: "status", label: "وضعیت", type: "computed", hideInForm: true, colors: { "نرمال": C.ok, "هشدار": C.warn, "بحرانی": C.bad } },
      { key: "cause", label: "علت انحراف", type: "textarea", hideInTable: true },
      { key: "action", label: "اقدام پیشنهادی", type: "textarea", hideInTable: true },
    ],
  },
  // ------------------------------------------------------------- Activity log (read-only)
  activityLogs: {
    key: "activityLogs", title: "لاگ فعالیت کاربران", singular: "رویداد", icon: "History",
    description: "ردیابی کامل ورود، ایجاد، ویرایش و حذف رکوردها (Audit Trail).",
    fields: [
      { key: "userName", label: "کاربر", type: "text" },
      { key: "action", label: "اقدام", type: "text", colors: { "ورود": C.info, "ایجاد": C.ok, "ویرایش": C.warn, "حذف": C.bad, "پشتیبان‌گیری": C.gold, "خروجی‌گیری": C.violet } },
      { key: "module", label: "ماژول", type: "text" },
      { key: "recordId", label: "شناسه رکورد", type: "number" },
      { key: "details", label: "جزئیات", type: "text" },
      { key: "createdAt", label: "زمان", type: "computed", hideInForm: true },
    ],
  },
};

export const moduleDefs = Object.values(modules);

// Sidebar navigation structure
export const navGroups = [
  { label: "مرکز فرماندهی", items: [{ key: "dashboard", title: "داشبورد مدیریتی", icon: "LayoutDashboard" }] },
  {
    label: "تضمین کیفیت", items: [
      { key: "documents", title: "کنترل مستندات", icon: "FileText" },
      { key: "audits", title: "ممیزی‌ها", icon: "ClipboardCheck" },
      { key: "nonconformities", title: "عدم‌انطباق‌ها", icon: "AlertOctagon" },
      { key: "capas", title: "اقدامات CAPA", icon: "Wrench" },
      { key: "kpis", title: "شاخص‌های عملکرد", icon: "Gauge" },
      { key: "calibrations", title: "کالیبراسیون", icon: "Ruler" },
      { key: "consumptions", title: "انحراف مصرف", icon: "Scale" },
    ],
  },
  {
    label: "ریسک و HSE", items: [
      { key: "risks", title: "ارزیابی ریسک", icon: "ShieldAlert" },
      { key: "hseEvents", title: "رویدادهای HSE", icon: "HardHat" },
    ],
  },
  {
    label: "تجربه مشتری", items: [
      { key: "customers", title: "مشتریان (CRM)", icon: "Handshake" },
      { key: "complaints", title: "شکایات مشتریان", icon: "MessageSquareWarning" },
    ],
  },
  {
    label: "مدیریت سامانه", items: [
      { key: "users", title: "کاربران", icon: "Users" },
      { key: "factories", title: "کارخانه‌ها", icon: "Factory" },
      { key: "reports", title: "مرکز گزارش‌گیری", icon: "Printer" },
      { key: "settings", title: "امنیت و پشتیبان‌گیری", icon: "Settings" },
    ],
  },
];

export const hrefFor = (key: string) =>
  key === "dashboard" ? "/dashboard" : key === "reports" ? "/reports" : key === "settings" ? "/settings" : `/m/${key}`;
