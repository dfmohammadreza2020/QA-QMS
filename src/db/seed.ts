// ---------------------------------------------------------------------------
// Idempotent seeder — runs lazily on first API hit if the DB is empty.
// Provides realistic master/transaction data for every QMS module.
// ---------------------------------------------------------------------------
import { db } from "@/db";
import {
  factories, users, documents, audits, nonconformities, capas, risks,
  hseEvents, customers, complaints, kpis, kpiValues, calibrations,
  consumptions, activityLogs, settings,
} from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { isoDaysAgo, faMonth } from "@/lib/format";
import { ensureSchema } from "@/db/migrate";
import { initDb } from "@/db";

let seeded = false;
let setupPromise: Promise<boolean> | null = null;

// Self-healing bootstrap: initialises the engine, creates tables (if missing)
// then seeds master data. Concurrent requests share the same promise.
export async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  if (!setupPromise) {
    setupPromise = (async () => {
      try {
        await initDb();
        await ensureSchema();
        const existing = await db.select().from(users).limit(1);
        if (existing.length === 0) await seedAll();
        return true;
      } catch (e) {
        setupPromise = null; // allow retry on next request
        console.error("bootstrap deferred:", e instanceof Error ? e.message : e);
        return false;
      }
    })();
  }
  const ok = await setupPromise;
  if (ok) seeded = true;
}

async function seedAll() {
  // ------------------------------------------------------------ Factories
  const fRows = await db.insert(factories).values([
    { code: "HQ", name: "دفتر مرکزی", location: "تهران — خیابان مطهری", manager: "مهندس رضایی", phone: "021-88301000", status: "فعال" },
    { code: "F1", name: "کارخانه شماره ۱", location: "کرج — شهرک صنعتی اشتهارد", manager: "مهندس کریمی", phone: "026-34420110", status: "فعال" },
    { code: "F2", name: "کارخانه شماره ۲", location: "قزوین — شهرک صنعتی البرز", manager: "مهندس مرادی", phone: "028-32210450", status: "فعال" },
    { code: "F3", name: "کارخانه شماره ۳", location: "همدان — شهرک صنعتی بوعلی", manager: "مهندس احمدی", phone: "081-34258900", status: "فعال" },
    { code: "F4", name: "کارخانه شماره ۴", location: "کرمانشاه — شهرک صنعتی بیستون", manager: "مهندس شریفی", phone: "083-34560220", status: "فعال" },
    { code: "F5", name: "کارخانه شماره ۵", location: "ارومیه — شهرک صنعتی", manager: "مهندس نجفی", phone: "044-34421780", status: "فعال" },
    { code: "F6", name: "کارخانه شماره ۶", location: "تبریز — شهرک صنعتی شهید سلیمی", manager: "مهندس قاسمی", phone: "041-34420930", status: "فعال" },
  ]).returning();

  // ------------------------------------------------------------ Users
  const u = (username: string, password: string, name: string, role: string, factoryId: number | null, phone: string) =>
    ({ username, passwordHash: hashPassword(password), name, role, factoryId, phone, email: `${username}@basparfoam.ir`, status: "فعال" });

  await db.insert(users).values([
    u("admin", "admin123", "صغری کشفی", "ادمین", fRows[0].id, "0912-3040506"),
    u("ceo", "ceo123", "مهندس محمد حسینی", "مدیرعامل", fRows[0].id, "0912-1112233"),
    u("f1manager", "f1-2026", "مهندس کریمی", "مدیر کارخانه", fRows[1].id, "0912-4455667"),
    u("qa.manager", "qa123", "مهندس صادقی", "مدیر واحد", fRows[1].id, "0912-7788990"),
    u("qc.expert", "qc123", "سرکار عسگری", "کارشناس", fRows[1].id, "0912-3344556"),
    u("operator1", "op123", "آقای جعفری", "اپراتور", fRows[2].id, "0912-9988776"),
    u("auditor", "audit123", "دکتر امینی", "بازرس", fRows[0].id, "0912-5544332"),
    u("guest", "guest", "کاربر مهمان", "مهمان", null, "-"),
  ]);

  // ------------------------------------------------------------ Documents
  const docType = ["روش اجرایی", "دستورالعمل کار", "فرم", "استاندارد", "سیاست‌نامه"];
  await db.insert(documents).values([
    { code: "QA-PR-001", title: "روش اجرایی کنترل مستندات و سوابق", type: docType[0], revision: "03", status: "تأیید شده", owner: "سرکار کشفی", approver: "مدیرعامل", factoryId: fRows[0].id, issueDate: isoDaysAgo(700), reviewDate: isoDaysAgo(-120), notes: "بازنگری سوم — افزودن بایگانی الکترونیک" },
    { code: "QA-PR-002", title: "روش اجرایی ممیزی داخلی", type: docType[0], revision: "02", status: "تأیید شده", owner: "دکتر امینی", approver: "مدیرعامل", factoryId: fRows[0].id, issueDate: isoDaysAgo(650), reviewDate: isoDaysAgo(-45) },
    { code: "QA-PR-003", title: "روش اجرایی اقدام اصلاحی و پیشگیرانه (CAPA)", type: docType[0], revision: "04", status: "تأیید شده", owner: "مهندس صادقی", approver: "مدیرعامل", factoryId: fRows[0].id, issueDate: isoDaysAgo(600), reviewDate: isoDaysAgo(-200) },
    { code: "PR-WI-101", title: "دستورالعمل کنترل پارامترهای خط اکستروژن", type: docType[1], revision: "05", status: "تأیید شده", owner: "مهندس کریمی", approver: "مدیر کارخانه", factoryId: fRows[1].id, issueDate: isoDaysAgo(400), reviewDate: isoDaysAgo(-30) },
    { code: "QC-WI-201", title: "دستورالعمل آزمون چگالی فوم سلفی", type: docType[1], revision: "02", status: "در حال بازنگری", owner: "سرکار عسگری", approver: "مدیر تضمین کیفیت", factoryId: fRows[1].id, issueDate: isoDaysAgo(430), reviewDate: isoDaysAgo(20), notes: "هم‌راستاسازی با استاندارد ملی ۱۲۰۳۸" },
    { code: "QC-FR-301", title: "فرم گزارش بازرسی ورودی مواد اولیه", type: docType[2], revision: "01", status: "تأیید شده", owner: "واحد کنترل کیفیت", approver: "مدیر تضمین کیفیت", factoryId: fRows[2].id, issueDate: isoDaysAgo(380), reviewDate: isoDaysAgo(-90) },
    { code: "HSE-PR-501", title: "روش اجرایی گزارش‌دهی حوادث و شبه‌حوادث", type: docType[0], revision: "01", status: "در چرخه تأیید", owner: "واحد HSE", approver: "مدیرعامل", factoryId: fRows[1].id, issueDate: isoDaysAgo(15), reviewDate: isoDaysAgo(-350) },
    { code: "ST-IS-9001", title: "استاندارد ISO 9001:2015 — الزامات", type: docType[3], revision: "2015", status: "تأیید شده", owner: "تضمین کیفیت", approver: "مدیرعامل", factoryId: fRows[0].id, issueDate: isoDaysAgo(900), reviewDate: isoDaysAgo(-500) },
    { code: "MN-PL-001", title: "سیاست‌نامه کیفیت، محیط‌زیست و ایمنی سازمان", type: docType[4], revision: "02", status: "تأیید شده", owner: "مدیرعامل", approver: "هیئت مدیره", factoryId: fRows[0].id, issueDate: isoDaysAgo(365), reviewDate: isoDaysAgo(-365) },
    { code: "PR-WI-102", title: "دستورالعمل بسته‌بندی رول‌های فوم پلی‌اتیلن", type: docType[1], revision: "03", status: "تأیید شده", owner: "مهندس مرادی", approver: "مدیر کارخانه", factoryId: fRows[2].id, issueDate: isoDaysAgo(350), reviewDate: isoDaysAgo(40) },
  ]);

  // ------------------------------------------------------------ Audits
  await db.insert(audits).values([
    { code: "AUD-1403-01", title: "ممیزی داخلی جامع سیستم مدیریت کیفیت", standard: "ISO 9001:2015", scope: "کلیه فرآیندهای تولید و پشتیبانی", leadAuditor: "دکتر امینی", unit: "تولید", factoryId: fRows[1].id, auditDate: isoDaysAgo(95), findings: 12, ncCount: 3, score: 84, status: "بسته" },
    { code: "AUD-1403-02", title: "ممیزی داخلی واحد کنترل کیفیت", standard: "ISO 9001:2015", scope: "آزمایشگاه و بازرسی", leadAuditor: "دکتر امینی", unit: "کنترل کیفیت", factoryId: fRows[1].id, auditDate: isoDaysAgo(72), findings: 7, ncCount: 1, score: 89, status: "گزارش صادر شده" },
    { code: "AUD-1403-03", title: "ممیزی HSE کارخانه ۲", standard: "ISO 45001:2018", scope: "ایمنی خطوط تولید", leadAuditor: "مهندس توکلی", unit: "HSE", factoryId: fRows[2].id, auditDate: isoDaysAgo(60), findings: 9, ncCount: 2, score: 78, status: "بسته" },
    { code: "AUD-1403-04", title: "ممیزی محیط‌زیست پساب و پسماند", standard: "ISO 14001:2015", scope: "جنبه‌های محیط‌زیست", leadAuditor: "مهندس توکلی", unit: "HSE", factoryId: fRows[3].id, auditDate: isoDaysAgo(45), findings: 5, ncCount: 1, score: 82, status: "بسته" },
    { code: "AUD-1403-05", title: "ممیزی رسیدگی به شکایات مشتریان", standard: "ISO 10002", scope: "فرآیند CRM", leadAuditor: "دکتر امینی", unit: "فروش", factoryId: fRows[0].id, auditDate: isoDaysAgo(30), findings: 4, ncCount: 0, score: 91, status: "گزارش صادر شده" },
    { code: "AUD-1403-06", title: "ممیزی خارجی تمدید گواهی‌نامه", standard: "ISO 9001:2015", scope: "کل سازمان", leadAuditor: "شرکت CB", unit: "همه واحدها", factoryId: fRows[1].id, auditDate: isoDaysAgo(18), findings: 8, ncCount: 2, score: 86, status: "در حال اجرا" },
    { code: "AUD-1403-07", title: "ممیزی آموزش و صلاحیت پرسنل", standard: "ISO 10015", scope: "منابع انسانی", leadAuditor: "دکتر امینی", unit: "منابع انسانی", factoryId: fRows[4].id, auditDate: isoDaysAgo(10), findings: 3, ncCount: 0, score: 93, status: "برنامه‌ریزی" },
    { code: "AUD-1403-08", title: "ممیزی ریسک و پیوست کسب‌وکار", standard: "ISO 31000", scope: "مدیریت ریسک", leadAuditor: "شرکت CB", unit: "برنامه‌ریزی", factoryId: fRows[5].id, auditDate: isoDaysAgo(-12), findings: 0, ncCount: 0, score: 0, status: "برنامه‌ریزی" },
  ]);

  // ------------------------------------------------------------ Nonconformities
  const ncCat = ["مواد اولیه", "فرآیند تولید", "تجهیزات", "نیروی انسانی", "بسته‌بندی", "نگهداشت و انبار"];
  await db.insert(nonconformities).values([
    { code: "NC-101", title: "خاموشی سطحی رول فوم تولیدی رآکتور ۲", category: ncCat[1], severity: "مهم", source: "بازرسی خط", detectedDate: isoDaysAgo(88), factoryId: fRows[1].id, owner: "مهندس کریمی", rootCause: "نوسان دمای ناحیه ذوب به علت خرابی ترموکوپل", correction: "تعویض ترموکوپل و کالیبراسیون مجدد کنترلر", status: "بسته" },
    { code: "NC-102", title: "چگالی خارج از تلرانس در بچ LDPE وارداتی", category: ncCat[0], severity: "قابل توجه", source: "آزمون QC", detectedDate: isoDaysAgo(75), factoryId: fRows[1].id, owner: "سرکار عسگری", rootCause: "تغییر تأمین‌کننده بدون ارزیابی مجدد", correction: "مرجوعی محموله و به‌روزرسانی فهرست تأمین‌کنندگان", status: "بسته" },
    { code: "NC-103", title: "برش نامتقارن ورق‌های فوم به سفارش مشتری خودرویی", category: ncCat[1], severity: "مهم", source: "شکایت مشتری", detectedDate: isoDaysAgo(66), factoryId: fRows[2].id, owner: "مهندس مرادی", rootCause: "فرسودگی تیغه برش و عدم پایش دوره‌ای", correction: "تعریف چرخه تعویض تیغه در برنامه TPM", status: "اقدام اصلاحی" },
    { code: "NC-104", title: "عدم استفاده از تجهیزات حفاظت فردی در خط اختلاط", category: ncCat[3], severity: "قابل توجه", source: "ممیزی داخلی", detectedDate: isoDaysAgo(58), factoryId: fRows[1].id, owner: "واحد HSE", rootCause: "کمبود آموزش نیروی جدید", correction: "آموزش مجدد + نظارت مستمر شیفت", status: "در حال بررسی" },
    { code: "NC-105", title: "نشتی روغن هیدرولیک پرس ۳۰۰ تنی", category: ncCat[2], severity: "بحرانی", source: "بازرسی خط", detectedDate: isoDaysAgo(41), factoryId: fRows[3].id, owner: "واحد نگهداری و تعمیرات", rootCause: "فرسودگی اورینگ سیلندر اصلی", correction: "تعویض سیل و ثبت در PM", status: "اقدام اصلاحی" },
    { code: "NC-106", title: "آسیب رطوبتی مواد اولیه در انبار ۲", category: ncCat[5], severity: "مهم", source: "بازرسی انبار", detectedDate: isoDaysAgo(35), factoryId: fRows[2].id, owner: "مسئول انبار", rootCause: "خرابی سیستم تهویه انبار", correction: "تعمیر تهویه و پایش رطوبت روزانه", status: "بسته" },
    { code: "NC-107", title: "پارگی درز لمینت فیلم آلومینیومی", category: ncCat[1], severity: "جزئی", source: "آزمون QC", detectedDate: isoDaysAgo(28), factoryId: fRows[1].id, owner: "اپراتور خط", rootCause: "تنش کشش بالاتر از حد طراحی", correction: "بازتنظیم تنش کشش", status: "بسته" },
    { code: "NC-108", title: "خطای لیبل‌گذاری بسته‌بندی سفارش صادراتی", category: ncCat[4], severity: "قابل توجه", source: "شکایت مشتری", detectedDate: isoDaysAgo(22), factoryId: fRows[5].id, owner: "سرپرست بسته‌بندی", rootCause: "عدم کنترل دومرحله‌ای لیبل", correction: "افزودن چک‌لیست کنترل دوم", status: "در حال بررسی" },
    { code: "NC-109", title: "رنگ‌پذیری ناهمگون فوم رنگی سفارشی", category: ncCat[1], severity: "جزئی", source: "بازرسی خط", detectedDate: isoDaysAgo(15), factoryId: fRows[4].id, owner: "سرپرست تولید", rootCause: "مستربچ رنگی نزدیک انقضا", correction: "کنترل FIFO مواد افزودنی", status: "باز" },
    { code: "NC-110", title: "انحراف ضخامت ورق فوم ۱۰ میلی‌متری", category: ncCat[2], severity: "مهم", source: "آزمون QC", detectedDate: isoDaysAgo(9), factoryId: fRows[1].id, owner: "واحد نگهداری و تعمیرات", rootCause: "لقی غلتک‌های کلندر", correction: "سرویس مکانیکی غلتک‌ها", status: "باز" },
    { code: "NC-111", title: "تأخیر در تحویل به علت نقص مستندات حمل", category: ncCat[5], severity: "جزئی", source: "ممیزی خارجی", detectedDate: isoDaysAgo(5), factoryId: fRows[0].id, owner: "واحد لجستیک", rootCause: "عدم انطباق مدارک با نسخه جدید فرم", correction: "به‌روزرسانی فرم حمل", status: "باز" },
    { code: "NC-112", title: "حباب سطحی در فوم EVA سفارش ویژه", category: ncCat[1], severity: "قابل توجه", source: "بازرسی خط", detectedDate: isoDaysAgo(2), factoryId: fRows[2].id, owner: "مهندس فرآیند", rootCause: "در حال تحلیل 5Why", status: "در حال بررسی" },
  ]);

  // ------------------------------------------------------------ CAPA
  await db.insert(capas).values([
    { code: "CA-201", type: "اقدام اصلاحی", title: "رفع خاموشی سطحی رول‌های خط اکستروژن", source: "عدم‌انطباق", method: "8D", rootCause: "خرابی ترموکوپل ناحیه ذوب", actionPlan: "۱) تعویض ترموکوپل ۲) کالیبراسیون ۳) پایش آنلاین دما", responsible: "مهندس کریمی", factoryId: fRows[1].id, openDate: isoDaysAgo(88), dueDate: isoDaysAgo(58), effectiveness: 95, status: "بسته" },
    { code: "CA-202", type: "اقدام اصلاحی", title: "کنترل ورودی مستربچ رنگی", source: "شکایت مشتری", method: "5Why", rootCause: "استفاده از مستربچ نزدیک انقضا", actionPlan: "پیاده‌سازی FIFO + بازرسی ورودی تقویت‌شده", responsible: "سرکار عسگری", factoryId: fRows[4].id, openDate: isoDaysAgo(60), dueDate: isoDaysAgo(20), effectiveness: 70, status: "منتظر تأیید اثربخشی" },
    { code: "CA-203", type: "اقدام پیشگیرانه", title: "برنامه TPM برای تیغه‌های برش", source: "شکایت مشتری", method: "FMEA", rootCause: "فرسودگی پیش‌بینی‌نشده تیغه", actionPlan: "تعریف PM دوره‌ای + ثبت ساعات کارکرد", responsible: "واحد نگهداری و تعمیرات", factoryId: fRows[2].id, openDate: isoDaysAgo(66), dueDate: isoDaysAgo(6), effectiveness: 0, status: "در حال اقدام" },
    { code: "CA-204", type: "اقدام اصلاحی", title: "رفع ریشه‌ای نشتی روغن پرس", source: "عدم‌انطباق", method: "Fishbone", rootCause: "فرسودگی اورینگ + نبود آلارم فشار", actionPlan: "تعویض سیل، نصب سوئیچ فشار، افزودن به چک‌لیست PM", responsible: "واحد نگهداری و تعمیرات", factoryId: fRows[3].id, openDate: isoDaysAgo(41), dueDate: isoDaysAgo(-4), effectiveness: 0, status: "معوق" },
    { code: "CA-205", type: "اقدام پیشگیرانه", title: "ارتقای فرهنگ استفاده از PPE", source: "ممیزی داخلی", method: "5Why", rootCause: "آموزش ناکافی نیروهای جدید", actionPlan: "آموزش الزامی + کارت تذکر + پایش TBM", responsible: "واحد HSE", factoryId: fRows[1].id, openDate: isoDaysAgo(58), dueDate: isoDaysAgo(12), effectiveness: 55, status: "در حال اقدام" },
    { code: "CA-206", type: "اقدام اصلاحی", title: "مهار آسیب رطوبتی انبار مواد", source: "عدم‌انطباق", method: "Fishbone", rootCause: "خرابی تهویه و نبود پایش رطوبت", actionPlan: "تعمیر تهویه + نصب دیتالاگر رطوبت", responsible: "مسئول انبار", factoryId: fRows[2].id, openDate: isoDaysAgo(35), dueDate: isoDaysAgo(-5), effectiveness: 88, status: "بسته" },
    { code: "PA-207", type: "اقدام پیشگیرانه", title: "کاهش ریسک تکیه بر تک‌تأمین‌کننده LDPE", source: "تحلیل ریسک", method: "FMEA", rootCause: "تمرکز زنجیره تأمین", actionPlan: "احراز صلاحیت دو تأمین‌کننده جایگزین", responsible: "واحد خرید", factoryId: fRows[0].id, openDate: isoDaysAgo(25), dueDate: isoDaysAgo(-60), effectiveness: 0, status: "در حال اقدام" },
    { code: "CA-208", type: "اقدام اصلاحی", title: "کنترل دومرحله‌ای لیبل محصولات صادراتی", source: "شکایت مشتری", method: "8D", rootCause: "عدم وجود کنترل نهایی لیبل", actionPlan: "چک‌لیست نهایی + امضای دو نفره", responsible: "سرپرست بسته‌بندی", factoryId: fRows[5].id, openDate: isoDaysAgo(22), dueDate: isoDaysAgo(-8), effectiveness: 0, status: "باز" },
    { code: "CA-209", type: "اقدام اصلاحی", title: "تحلیل علت ریشه‌ای حباب فوم EVA", source: "عدم‌انطباق", method: "5Why", rootCause: "", actionPlan: "تیم 8D تشکیل و نمونه‌برداری انجام شد", responsible: "مهندس فرآیند", factoryId: fRows[2].id, openDate: isoDaysAgo(2), dueDate: isoDaysAgo(-28), effectiveness: 0, status: "باز" },
  ]);

  // ------------------------------------------------------------ Risks
  const r = (code: string, title: string, category: string, p: number, s: number, mitigation: string, owner: string, factoryId: number, status: string) => {
    const rpn = p * s;
    const level = rpn >= 15 ? "بحرانی" : rpn >= 10 ? "زیاد" : rpn >= 5 ? "متوسط" : "کم";
    return { code, title, category, probability: p, severity: s, rpn, level, mitigation, owner, factoryId, reviewDate: isoDaysAgo(-90), status };
  };
  await db.insert(risks).values([
    r("RSK-01", "قطعی برق و توقف خطوط اکستروژن", "تجهیزات", 3, 5, "ژنراتور پشتیبان + قرارداد برق اضطراری", "واحد نگهداری", fRows[1].id, "در حال کاهش"),
    r("RSK-02", "نوسان قیمت و کمبود مواد اولیه پلی‌اتیلن", "تأمین‌کنندگان", 4, 4, "احراز صلاحیت تأمین‌کننده جایگزین + موجودی امن", "واحد خرید", fRows[0].id, "باز"),
    r("RSK-03", "حریق در انبار مواد پلیمری", "HSE", 2, 5, "سیستم اعلام و اطفای حریق + تمرین مانور", "واحد HSE", fRows[2].id, "کنترل‌شده"),
    r("RSK-04", "عبور محصول غیرهمسان از بازرسی نهایی", "کیفیت", 3, 4, "استقرار SPC + آموزش بازرسان", "تضمین کیفیت", fRows[1].id, "در حال کاهش"),
    r("RSK-05", "خروج نیروی متخصص کلیدی", "منابع انسانی", 3, 3, "برنامه جانشین‌پروری + مستندسازی دانش", "منابع انسانی", fRows[0].id, "باز"),
    r("RSK-06", "تخلیه پساب خارج از حد مجاز", "محیط زیست", 2, 4, "پایش هفتگی pH و COD", "واحد HSE", fRows[3].id, "کنترل‌شده"),
    r("RSK-07", "کاهش سفارش مشتری کلیدی خودرویی", "مشتریان", 3, 4, "تنوع سبد مشتری + جلسات QBR", "واحد فروش", fRows[0].id, "در حال کاهش"),
    r("RSK-08", "خرابی غافلگیرکننده خط لمینیشن", "تجهیزات", 2, 4, "PM پیشگیرانه + قطعات یدکی حیاتی", "واحد نگهداری", fRows[1].id, "کنترل‌شده"),
    r("RSK-09", "ریسک ارزی در واردات مستربچ", "مالی", 4, 3, "پوشش ارزی + خرید تدریجی", "واحد مالی", fRows[0].id, "باز"),
    r("RSK-10", "تأخیر پروژه راه‌اندازی خط جدید کارخانه ۶", "پروژه", 3, 3, "مدیریت پروژه چابک + بافر زمان‌بندی", "واحد برنامه‌ریزی", fRows[5].id, "در حال کاهش"),
    r("RSK-11", "خطای انسانی در تنظیم پارامترهای فرآیند", "فرآیندی", 3, 2, "قفل پارامترها + مجوز تغییر", "مهندس فرآیند", fRows[2].id, "کنترل‌شده"),
    r("RSK-12", "نشت اطلاعات فنی فرمولاسیون", "کیفیت", 2, 4, "کنترل دسترسی + NDA کارکنان", "فناوری اطلاعات", fRows[0].id, "کنترل‌شده"),
    r("RSK-13", "خوردگی مخازن آب فرآیندی", "فرآیندی", 2, 3, "بازرسی دوره‌ای ضخامت", "واحد نگهداری", fRows[4].id, "کنترل‌شده"),
  ]);

  // ------------------------------------------------------------ HSE events
  await db.insert(hseEvents).values([
    { code: "HSE-01", type: "حادثه", title: "سورفیس دست کارگر بر اثر تماس با سطح داغ", factoryId: fRows[1].id, eventDate: isoDaysAgo(80), severity: "متوسط", injured: 1, lostDays: 3, description: "تماس دست با نازل داغ هنگام تمیزکاری", action: "نصب حفاظ + الزام دستکش نسوز", status: "بسته" },
    { code: "HSE-02", type: "شبه حادثه (Near Miss)", title: "سقوط رول فوم از لیفتراک بدون مصدوم", factoryId: fRows[2].id, eventDate: isoDaysAgo(62), severity: "جزئی", injured: 0, lostDays: 0, description: "عدم بستن تسمه ایمنی بار", action: "آموزش مجدد رانندگان", status: "بسته" },
    { code: "HSE-03", type: "رفتار ناایمن", title: "کار بدون عینک ایمنی در خط برش", factoryId: fRows[1].id, eventDate: isoDaysAgo(50), severity: "جزئی", injured: 0, lostDays: 0, action: "تذکر + ثبت در سیستم رفتارمحور", status: "بسته" },
    { code: "HSE-04", type: "شرایط ناایمن", title: "انسداد راهروی خروج اضطراری به علت انبارش غیرمجاز", factoryId: fRows[3].id, eventDate: isoDaysAgo(44), severity: "متوسط", injured: 0, lostDays: 0, action: "رفع انسداد + خط‌کشی مجدد راهرو", status: "بسته" },
    { code: "HSE-05", type: "بازرسی HSE", title: "بازرسی ماهانه تجهیزات اطفای حریق", factoryId: fRows[1].id, eventDate: isoDaysAgo(30), severity: "جزئی", injured: 0, lostDays: 0, description: "۲ خاموش‌کننده نیازمند شارژ", action: "شارژ و ثبت در کارت معاینه", status: "بسته" },
    { code: "HSE-06", type: "آموزش HSE", title: "کارگاه اطفای حریق و تخلیه اضطراری", factoryId: fRows[4].id, eventDate: isoDaysAgo(25), severity: "جزئی", injured: 0, lostDays: 0, description: "۴۰ نفر شرکت‌کننده", action: "ثبت سوابق آموزشی", status: "بسته" },
    { code: "HSE-07", type: "ارزیابی JSA", title: "بازنگری JSA کار با کاردک برش", factoryId: fRows[2].id, eventDate: isoDaysAgo(18), severity: "جزئی", injured: 0, lostDays: 0, action: "افزودن کنترل قفل و برچسب (LOTO)", status: "در حال بررسی" },
    { code: "HSE-08", type: "مجوز کار (PTW)", title: "صدور مجوز کار با آتش — جوشکاری سازه انبار", factoryId: fRows[5].id, eventDate: isoDaysAgo(12), severity: "جزئی", injured: 0, lostDays: 0, action: "ناظر آتش + خاموش‌کننده آماده", status: "بسته" },
    { code: "HSE-09", type: "حادثه", title: "آسیب کمر هنگام جابه‌جایی دستی کیسه مواد", factoryId: fRows[4].id, eventDate: isoDaysAgo(8), severity: "متوسط", injured: 1, lostDays: 5, description: "اصول ارگونومی رعایت نشده", action: "آموزش بلندکردن صحیح + ارائه تلمبه دستی", status: "در حال بررسی" },
    { code: "HSE-10", type: "شبه حادثه (Near Miss)", title: "نشت گاز استیکن در آزمایشگاه بدون آسیب", factoryId: fRows[1].id, eventDate: isoDaysAgo(3), severity: "جزئی", injured: 0, lostDays: 0, action: "سرویس شیر ایمنی + تست نشتی", status: "بسته" },
  ]);

  // ------------------------------------------------------------ Customers
  await db.insert(customers).values([
    { code: "CU-1001", name: "گروه صنعتی ایران‌خودرو", contact: "مهندس برقعی", phone: "021-48901", email: "po@ikco.ir", industry: "خودروسازی", factoryId: fRows[0].id, score: 92, nps: 65, csat: 88, status: "فعال", notes: "مشتری راهبردی — قرارداد چارچوبی سالانه" },
    { code: "CU-1002", name: "سایپا — گروه خودروسازی", contact: "سرکار موسوی", phone: "021-44901", email: "qa@saipa.ir", industry: "خودروسازی", factoryId: fRows[0].id, score: 85, nps: 45, csat: 82, status: "فعال" },
    { code: "CU-1003", name: "کاله — صنایع غذایی", contact: "مهندس ایزدی", phone: "021-46030", email: "supply@kaleh.ir", industry: "بسته‌بندی", factoryId: fRows[1].id, score: 88, nps: 55, csat: 90, status: "فعال" },
    { code: "CU-1004", name: "پارس خزر", contact: "آقای رمضانی", phone: "021-33900", email: "info@parskhazar.ir", industry: "لوازم خانگی", factoryId: fRows[2].id, score: 78, nps: 30, csat: 75, status: "در معرض خطر", notes: "کاهش سفارش ۲۰٪ در فصل جاری — پیگیری QBR" },
    { code: "CU-1005", name: "عمران و توسعه پایا", contact: "مهندس نادری", phone: "021-88770", email: "-", industry: "ساختمان", factoryId: fRows[3].id, score: 81, nps: 40, csat: 80, status: "فعال" },
    { code: "CU-1006", name: "شرکت بازرگانی توس تجارت", contact: "سرکار رفیعی", phone: "041-35520", email: "trade@tos.co", industry: "بازرگانی", factoryId: fRows[5].id, score: 90, nps: 60, csat: 92, status: "فعال", notes: "همکار صادراتی — بازار کشور همسایه" },
    { code: "CU-1007", name: "پارس پنبه ریس", contact: "آقای یوسفی", phone: "041-37800", email: "-", industry: "تولیدی", factoryId: fRows[5].id, score: 74, nps: 20, csat: 70, status: "در معرض خطر" },
    { code: "CU-1008", name: "گروه صنعتی انتخاب", contact: "مهندس داودی", phone: "021-55220", email: "purchase@entekhab.ir", industry: "لوازم خانگی", factoryId: fRows[2].id, score: 86, nps: 50, csat: 85, status: "فعال" },
  ]);

  // ------------------------------------------------------------ Complaints
  await db.insert(complaints).values([
    { code: "CMP-01", customerName: "ایران‌خودرو", product: "فوم سقف خودرو", title: "انحراف ابعادی برش فوم سقف", severity: "زیاد", receivedDate: isoDaysAgo(66), factoryId: fRows[2].id, rootCause: "فرسودگی تیغه برش", resolution: "جایگزینی محموله + اقدام اصلاحی CA-203", satisfaction: 4, status: "بسته" },
    { code: "CMP-02", customerName: "توس تجارت", product: "فوم ضربه‌گیر صادراتی", title: "لیبل ناهمخوان با پروفرما", severity: "متوسط", receivedDate: isoDaysAgo(22), factoryId: fRows[5].id, rootCause: "عدم کنترل دومرحله‌ای لیبل", resolution: "چک‌لیست کنترل دوم", satisfaction: 3, status: "پاسخ داده شده" },
    { code: "CMP-03", customerName: "کاله", product: "فوم بسته‌بندی لبنیات", title: "تأخیر ۴۸ ساعته در تحویل", severity: "کم", receivedDate: isoDaysAgo(40), factoryId: fRows[1].id, rootCause: "خرابی خط موقت", resolution: "عذرخواهی + برنامه جبران", satisfaction: 5, status: "بسته" },
    { code: "CMP-04", customerName: "پارس خزر", product: "فوم عایق صوتی", title: "نوسان چگالی در دو محموله اخیر", severity: "زیاد", receivedDate: isoDaysAgo(14), factoryId: fRows[2].id, rootCause: "در حال تحلیل داده SPC", resolution: "", satisfaction: 0, status: "در حال رسیدگی" },
    { code: "CMP-05", customerName: "سایپا", product: "فوم داشبورد", title: "بودن نامطلوب فوم تازه", severity: "متوسط", receivedDate: isoDaysAgo(9), factoryId: fRows[1].id, rootCause: "زمان هوادهی ناکافی", resolution: "افزایش زمان هوادهی انبار به ۴۸ ساعت", satisfaction: 0, status: "در حال رسیدگی" },
    { code: "CMP-06", customerName: "عمران و توسعه پایا", product: "فوم یونولیت سقفی", title: "شکستگی لبه ورق‌ها حین حمل", severity: "کم", receivedDate: isoDaysAgo(4), factoryId: fRows[3].id, rootCause: "چیدمان نامناسب پالت", resolution: "بازنگری الگوی چیدمان", satisfaction: 0, status: "ثبت شده" },
  ]);

  // ------------------------------------------------------------ KPIs + values
  const kpiSeed = [
    { code: "KPI-PR-01", name: "نرخ تحقق برنامه تولید", orgUnit: "تولید", measureUnit: "٪", target: 95, warning: 88, critical: 80, current: 92.5, direction: "بیشتر = بهتر", frequency: "ماهانه", owner: "مدیر کارخانه", formula: "تولید واقعی / برنامه × ۱۰۰", factoryId: fRows[1].id, values: [88, 90, 91, 89, 93, 94, 92, 91, 90, 93, 94, 92.5] },
    { code: "KPI-QC-01", name: "نرخ بازرسی موفق اولیه (FPY)", orgUnit: "کنترل کیفیت", measureUnit: "٪", target: 97, warning: 94, critical: 90, current: 94.8, direction: "بیشتر = بهتر", frequency: "ماهانه", owner: "سرکار عسگری", formula: "بچ‌های بدون دوباره‌کاری / کل × ۱۰۰", factoryId: fRows[1].id, values: [93, 94, 95.5, 94, 95, 96, 94.5, 95, 94, 95.2, 94.6, 94.8] },
    { code: "KPI-QA-01", name: "شاخص جامع کیفیت (امتیاز ممیزی)", orgUnit: "تضمین کیفیت", measureUnit: "امتیاز", target: 90, warning: 82, critical: 75, current: 86, direction: "بیشتر = بهتر", frequency: "فصلی", owner: "سرکار کشفی", formula: "میانگین موزون امتیاز ممیزی‌ها", factoryId: fRows[0].id, values: [80, 81, 83, 84, 85, 86, 84, 87, 88, 86, 87, 86] },
    { code: "KPI-QA-02", name: "نرخ بسته‌شدن به‌موقع CAPA", orgUnit: "تضمین کیفیت", measureUnit: "٪", target: 95, warning: 85, critical: 75, current: 78, direction: "بیشتر = بهتر", frequency: "ماهانه", owner: "مهندس صادقی", formula: "CAPA بسته در مهلت / کل × ۱۰۰", factoryId: fRows[0].id, values: [70, 72, 75, 74, 78, 80, 81, 79, 77, 76, 78, 78] },
    { code: "KPI-HSE-01", name: "نرخ شدت حوادث (روز ازدست‌رفته)", orgUnit: "HSE", measureUnit: "روز/ماه", target: 2, warning: 5, critical: 10, current: 4, direction: "کمتر = بهتر", frequency: "ماهانه", owner: "مدیر HSE", formula: "مجموع روزهای ازدست‌رفته", factoryId: fRows[1].id, values: [6, 5, 7, 4, 5, 3, 6, 5, 4, 5, 3, 4] },
    { code: "KPI-WH-01", name: "دقت موجودی انبار", orgUnit: "انبار", measureUnit: "٪", target: 99, warning: 96, critical: 92, current: 97.5, direction: "بیشتر = بهتر", frequency: "ماهانه", owner: "مسئول انبار", formula: "اقلام منطبق / کل اقلام × ۱۰۰", factoryId: fRows[2].id, values: [96, 96.5, 97, 97.2, 97, 97.8, 98, 97.5, 97.9, 97.4, 97.6, 97.5] },
    { code: "KPI-PM-01", name: "نرخ انجام PM برنامه‌ای", orgUnit: "نگهداری و تعمیرات", measureUnit: "٪", target: 95, warning: 90, critical: 85, current: 93, direction: "بیشتر = بهتر", frequency: "ماهانه", owner: "مدیر نگهداری", formula: "PM انجام‌شده / برنامه × ۱۰۰", factoryId: fRows[1].id, values: [89, 90, 91, 92, 90, 93, 94, 92, 93, 94, 92, 93] },
    { code: "KPI-PM-02", name: "نرخ خرابی اضطراری (CM/PM)", orgUnit: "نگهداری و تعمیرات", measureUnit: "نسبت", target: 0.2, warning: 0.35, critical: 0.5, current: 0.28, direction: "کمتر = بهتر", frequency: "ماهانه", owner: "مدیر نگهداری", formula: "ساعت CM / ساعت PM", factoryId: fRows[1].id, values: [0.42, 0.4, 0.38, 0.35, 0.33, 0.3, 0.32, 0.29, 0.3, 0.28, 0.29, 0.28] },
    { code: "KPI-SEC-01", name: "تعداد تخلفات ورود و خروج", orgUnit: "حراست", measureUnit: "مورد", target: 0, warning: 2, critical: 5, current: 1, direction: "کمتر = بهتر", frequency: "ماهانه", owner: "مسئول حراست", formula: "شمارش رویدادهای ثبت‌شده", factoryId: fRows[1].id, values: [3, 2, 2, 4, 1, 2, 1, 0, 2, 1, 1, 1] },
    { code: "KPI-HR-01", name: "نرخ جذب به‌موقع نیروی انسانی", orgUnit: "منابع انسانی", measureUnit: "٪", target: 90, warning: 80, critical: 70, current: 84, direction: "بیشتر = بهتر", frequency: "فصلی", owner: "مدیر منابع انسانی", formula: "جذب در مهلت / درخواست‌ها × ۱۰۰", factoryId: fRows[0].id, values: [78, 80, 82, 81, 83, 85, 84, 86, 85, 84, 85, 84] },
    { code: "KPI-PU-01", name: "نرخ خرید به‌موقع مواد اولیه", orgUnit: "خرید", measureUnit: "٪", target: 95, warning: 88, critical: 80, current: 90, direction: "بیشتر = بهتر", frequency: "ماهانه", owner: "مدیر خرید", formula: "سفارش‌های به‌موقع / کل × ۱۰۰", factoryId: fRows[0].id, values: [85, 86, 88, 87, 89, 90, 91, 89, 90, 91, 90, 90] },
    { code: "KPI-SA-01", name: "تحقق هدف فروش ماهانه", orgUnit: "فروش", measureUnit: "٪", target: 100, warning: 92, critical: 85, current: 96, direction: "بیشتر = بهتر", frequency: "ماهانه", owner: "مدیر فروش", formula: "فروش / بودجه × ۱۰۰", factoryId: fRows[0].id, values: [92, 94, 97, 95, 98, 99, 97, 96, 95, 97, 98, 96] },
    { code: "KPI-PL-01", name: "دقت برنامه‌ریزی تحویل (OTD)", orgUnit: "برنامه‌ریزی", measureUnit: "٪", target: 96, warning: 90, critical: 85, current: 91.5, direction: "بیشتر = بهتر", frequency: "ماهانه", owner: "مدیر برنامه‌ریزی", formula: "تحویل سرموعد / کل × ۱۰۰", factoryId: fRows[0].id, values: [88, 89, 90, 89.5, 91, 92, 91, 90.5, 91, 92, 91.8, 91.5] },
    { code: "KPI-FI-01", name: "نرخ وصول مطالبات در سررسید", orgUnit: "مالی", measureUnit: "٪", target: 90, warning: 82, critical: 75, current: 86, direction: "بیشتر = بهتر", frequency: "ماهانه", owner: "مدیر مالی", formula: "وصولی سرموعد / مطالبات × ۱۰۰", factoryId: fRows[0].id, values: [80, 81, 83, 84, 82, 85, 86, 85, 87, 86, 85, 86] },
    { code: "KPI-RD-01", name: "تعداد فرمولاسیون جدید تجاری‌سازی‌شده", orgUnit: "تحقیق و توسعه", measureUnit: "عدد/فصل", target: 3, warning: 2, critical: 1, current: 2, direction: "بیشتر = بهتر", frequency: "فصلی", owner: "مدیر R&D", formula: "شمارش محصولات معرفی‌شده", factoryId: fRows[0].id, values: [1, 1, 2, 2, 2, 3, 2, 2, 3, 2, 2, 2] },
    { code: "KPI-IT-01", name: "دسترس‌پذیری سامانه‌ها (آپ‌تایم)", orgUnit: "فناوری اطلاعات", measureUnit: "٪", target: 99.5, warning: 98.5, critical: 97, current: 99.2, direction: "بیشتر = بهتر", frequency: "ماهانه", owner: "مدیر IT", formula: "ساعت در دسترس / کل × ۱۰۰", factoryId: fRows[0].id, values: [98.8, 99, 99.1, 99, 99.3, 99.4, 99.2, 99.1, 99.3, 99.2, 99.4, 99.2] },
  ];

  for (let i = 0; i < kpiSeed.length; i++) {
    const { values, ...k } = kpiSeed[i];
    const inserted = await db.insert(kpis).values({ ...k, status: "فعال" }).returning();
    const kpiId = inserted[0].id;
    for (let m = 0; m < values.length; m++) {
      await db.insert(kpiValues).values({ kpiId, period: faMonth(values.length - 1 - m), value: values[m] });
    }
  }

  // ------------------------------------------------------------ Calibrations
  await db.insert(calibrations).values([
    { code: "CAL-01", instrument: "ترازوی دیجیتال آزمایشگاه 0.001g", factoryId: fRows[1].id, locUnit: "آزمایشگاه QC", lastDate: isoDaysAgo(200), nextDate: isoDaysAgo(-165), intervalMonths: 12, result: "تأیید", agency: "موسسه استاندارد", certificateNo: "CAL-1403-118", status: "معتبر" },
    { code: "CAL-02", instrument: "کولیس دیجیتال Mitutoyo", factoryId: fRows[1].id, locUnit: "خط تولید ۱", lastDate: isoDaysAgo(340), nextDate: isoDaysAgo(25), intervalMonths: 12, result: "تأیید", agency: "آزمایشگاه تأییدصلاحیت‌شده", certificateNo: "CAL-1403-201", status: "نزدیک سررسید" },
    { code: "CAL-03", instrument: "دستگاه کشش UT-50", factoryId: fRows[2].id, locUnit: "آزمایشگاه QC", lastDate: isoDaysAgo(390), nextDate: isoDaysAgo(20), intervalMonths: 12, result: "مشروط", agency: "موسسه استاندارد", certificateNo: "CAL-1402-980", status: "سررسید گذشته" },
    { code: "CAL-04", instrument: "ترموکوپل‌های ناحیه ذوب اکسترودر", factoryId: fRows[1].id, locUnit: "خط اکستروژن", lastDate: isoDaysAgo(88), nextDate: isoDaysAgo(-277), intervalMonths: 12, result: "تأیید", agency: "آزمایشگاه دما", certificateNo: "CAL-1403-412", status: "معتبر" },
    { code: "CAL-05", instrument: "میکرومتر ضخامت‌سنج", factoryId: fRows[3].id, locUnit: "بازرسی ورودی", lastDate: isoDaysAgo(150), nextDate: isoDaysAgo(-215), intervalMonths: 12, result: "تأیید", agency: "آزمایشگاه ابعاد", certificateNo: "CAL-1403-087", status: "معتبر" },
    { code: "CAL-06", instrument: "فشارسنج مدار هیدرولیک پرس", factoryId: fRows[3].id, locUnit: "تولید", lastDate: isoDaysAgo(95), nextDate: isoDaysAgo(-270), intervalMonths: 12, result: "تأیید", agency: "آزمایشگاه فشار", certificateNo: "CAL-1403-233", status: "معتبر" },
    { code: "CAL-07", instrument: "دستگاه سختی‌سنج Shore", factoryId: fRows[1].id, locUnit: "آزمایشگاه QC", lastDate: isoDaysAgo(260), nextDate: isoDaysAgo(-105), intervalMonths: 12, result: "تأیید", agency: "موسسه استاندارد", certificateNo: "CAL-1403-341", status: "معتبر" },
    { code: "CAL-08", instrument: "دماسنج لیزری محیطی", factoryId: fRows[4].id, locUnit: "انبار", lastDate: isoDaysAgo(320), nextDate: isoDaysAgo(45), intervalMonths: 12, result: "تأیید", agency: "آزمایشگاه دما", certificateNo: "CAL-1403-455", status: "نزدیک سررسید" },
  ]);

  // ------------------------------------------------------------ Consumption deviation (12 months)
  const mats = ["گرانول LDPE", "مستربچ سفید", "فیلم آلومینیوم", "چسب لمینت"];
  const cons: { m: number; mIdx: number; fact: number; act: number; std: number }[] = [
    { m: 11, mIdx: 0, fact: 1, act: 4250, std: 4100 }, { m: 10, mIdx: 0, fact: 1, act: 4180, std: 4100 },
    { m: 9, mIdx: 0, fact: 1, act: 4320, std: 4100 }, { m: 8, mIdx: 0, fact: 1, act: 4150, std: 4100 },
    { m: 7, mIdx: 0, fact: 1, act: 4290, std: 4100 }, { m: 6, mIdx: 1, fact: 1, act: 402, std: 390 },
    { m: 5, mIdx: 1, fact: 1, act: 418, std: 390 }, { m: 4, mIdx: 1, fact: 1, act: 396, std: 390 },
    { m: 3, mIdx: 2, fact: 2, act: 1250, std: 1200 }, { m: 2, mIdx: 2, fact: 2, act: 1180, std: 1200 },
    { m: 1, mIdx: 3, fact: 2, act: 88, std: 85 }, { m: 0, mIdx: 0, fact: 1, act: 4410, std: 4100 },
  ];
  let ci = 0;
  for (const c of cons) {
    ci++;
    const dev = Math.round((c.act - c.std) * 100) / 100;
    const pct = Math.round(((c.act - c.std) / c.std) * 1000) / 10;
    const abs = Math.abs(pct);
    await db.insert(consumptions).values({
      code: `CD-${String(ci).padStart(2, "0")}`,
      material: mats[c.mIdx], factoryId: fRows[c.fact].id, period: faMonth(c.m),
      actual: c.act, standard: c.std, deviation: dev, deviationPct: pct,
      cause: pct > 5 ? "افزایش ضایعات راه‌اندازی مجدد خط" : pct < -2 ? "بهینه‌سازی دستور مصرف" : "",
      action: abs > 5 ? "رسیدگی در جلسه هفتگی تولید و اصلاح دستور مصرف" : "",
      status: abs > 10 ? "بحرانی" : abs > 5 ? "هشدار" : "نرمال",
    });
  }

  // ------------------------------------------------------------ Activity log samples
  await db.insert(activityLogs).values([
    { userName: "صغری کشفی", action: "ایجاد", module: "کنترل مستندات", recordId: 1, details: "صدور نسخه ۰۳ روش اجرایی کنترل مستندات" },
    { userName: "دکتر امینی", action: "ویرایش", module: "ممیزی‌ها", recordId: 6, details: "ثبت نتایج ممیزی خارجی تمدید گواهی‌نامه" },
    { userName: "مهندس کریمی", action: "ایجاد", module: "CAPA", recordId: 4, details: "تعریف اقدام اصلاحی نشتی روغن پرس" },
    { userName: "سرکار عسگری", action: "خروجی‌گیری", module: "شکایات", recordId: null, details: "خروجی Excel گزارش شکایات فصل" },
  ]);

  // ------------------------------------------------------------ Settings
  await db.insert(settings).values([
    { key: "companyName", value: "شرکت دانش‌بنیان بسپارفوم غرب" },
    { key: "adminName", value: "صغری کشفی" },
    { key: "systemVersion", value: "1.0.0" },
    { key: "standards", value: "ISO 9001:2015 | ISO 14001:2015 | ISO 45001:2018 | ISO 10002 | ISO 31000 | ISO 19011 | ISO 10015 | ISO 55001 | IATF 16949" },
    { key: "lastBackup", value: new Date().toISOString() },
  ]);
}
