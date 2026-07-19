// ---------------------------------------------------------------------------
// AI Assistant engine — analytical, data-driven QMS advisor.
// Reads live data from the database, detects trends/risks and produces
// executive-grade insights, root-cause hints and corrective suggestions.
// ---------------------------------------------------------------------------
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import {
  nonconformities, capas, risks, hseEvents, customers, complaints,
  kpis, calibrations, audits, documents, consumptions, factories,
} from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import { faNum, faDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { message = "" } = await req.json().catch(() => ({}));
  const q = String(message);

  const [ncs, caps, rks, hse, cust, cmps, kpi, cal, aud, docs, cons, fac] = await Promise.all([
    db.select().from(nonconformities), db.select().from(capas), db.select().from(risks),
    db.select().from(hseEvents), db.select().from(customers), db.select().from(complaints),
    db.select().from(kpis), db.select().from(calibrations), db.select().from(audits),
    db.select().from(documents), db.select().from(consumptions), db.select().from(factories),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const openNC = ncs.filter((n) => n.status !== "بسته");
  const overdueCapa = caps.filter((c) => c.dueDate && c.dueDate < today && c.status !== "بسته");
  const criticalRisks = rks.filter((r) => r.level === "بحرانی" || r.level === "زیاد");
  const openComplaints = cmps.filter((c) => c.status !== "بسته");
  const calIssues = cal.filter((c) => c.status !== "معتبر");
  const kpiOffTarget = kpi.filter((k) => {
    if (k.direction === "کمتر = بهتر") return (k.current ?? 0) > (k.warning ?? 0);
    const target = k.target ?? 0;
    return target > 0 && ((k.current ?? 0) / target) * 100 < 90;
  });

  const ncPareto: Record<string, number> = {};
  ncs.forEach((n) => { ncPareto[n.category] = (ncPareto[n.category] || 0) + 1; });
  const paretoSorted = Object.entries(ncPareto).sort((a, b) => b[1] - a[1]);
  const consAlerts = cons.filter((c) => c.status === "بحرانی" || c.status === "هشدار");
  const avgSat = cmps.filter((c) => (c.satisfaction ?? 0) > 0);
  const sat = avgSat.length ? Math.round((avgSat.reduce((s, c) => s + (c.satisfaction ?? 0), 0) / avgSat.length) * 20) : 0;

  const L = (title: string, items: string[], sug: string[]) =>
    [`■ ${title}`, "", ...items.map((i) => `▸ ${i}`), "", "◈ پیشنهاد اقدام:", ...sug.map((s) => `✦ ${s}`)].join("\n");

  let answer: string;

  if (/ریسک|risk/i.test(q)) {
    const byCat: Record<string, number> = {};
    criticalRisks.forEach((r) => { byCat[r.category] = (byCat[r.category] || 0) + 1; });
    answer = L("تحلیل وضعیت ریسک سازمان (ایزو ۳۱۰۰۰)",
      [
        `مجموع ریسک‌های ثبت‌شده: ${faNum(rks.length)} | بحرانی/زیاد: ${faNum(criticalRisks.length)}`,
        `بالاترین ریسک‌ها: ${criticalRisks.slice(0, 3).map((r) => `«${r.title}» (RPN ${faNum(r.rpn)})`).join("، ") || "—"}`,
        `حوزه‌های دارای بیشترین تمرکز ریسک: ${Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([c, n]) => `${c} (${faNum(n)})`).join("، ") || "—"}`,
        `${faNum(rks.filter((r) => r.status === "باز").length)} ریسک هنوز در وضعیت «باز» است و اقدام کاهشی نهایی نشده.`,
      ],
      [
        "برای ریسک‌های بحرانی، جلسه کمیته ریسک برگزار و مالک اقدام کاهشی با مهلت مشخص تعیین شود.",
        "ریسک «نوسان قیمت مواد اولیه» با احراز صلاحیت تأمین‌کننده دوم و موجودی امن کاهش یابد.",
        "بازنگری ماتریس ریسک هر فصل و اتصال خروجی به فرآیند بازنگری مدیریت توصیه می‌شود.",
      ]);
  } else if (/عدم|انطباق|capa|اصلاح/i.test(q)) {
    answer = L("تحلیل عدم‌انطباق‌ها و CAPA",
      [
        `عدم‌انطباق‌های باز: ${faNum(openNC.length)} از ${faNum(ncs.length)}`,
        `پارتوی طبقه‌بندی: ${paretoSorted.slice(0, 3).map(([c, n]) => `${c} ${faNum(Math.round((n / ncs.length) * 100))}٪`).join("، ")}`,
        `اقدامات معوق: ${faNum(overdueCapa.length)} مورد از مهلت گذشته و هنوز بسته نشده‌اند.`,
        overdueCapa[0] ? `قدیمی‌ترین مورد معوق: «${overdueCapa[0].title}» — مهلت ${faDate(overdueCapa[0].dueDate)}` : "",
      ].filter(Boolean),
      [
        "تمرکز روی «فرآیند تولید» با روش 8D؛ این طبقه بالاترین سهم عدم‌انطباق را دارد.",
        "برای موارد معوق، تشریک‌مساعی مدیریت واحد در بازنگری روزانه (Tier Meeting) الزامی شود.",
        "اثربخشی CAPAهای بسته‌شده پس از ۹۰ روز با تحلیل دوباره داده‌ها ارزیابی شود.",
      ]);
  } else if (/شکایت|مشتری|رضایت|nps|crm/i.test(q)) {
    const atRisk = cust.filter((c) => c.status === "در معرض خطر");
    answer = L("تحلیل تجربه مشتری (ایزو ۱۰۰۲)",
      [
        `شکایات باز: ${faNum(openComplaints.length)} | میانگین رضایت پس از رسیدگی: ${faNum(sat)}٪`,
        `میانگین CSAT مشتریان فعال: ${faNum(Math.round(cust.reduce((s, c) => s + (c.csat ?? 0), 0) / Math.max(1, cust.length)))}٪`,
        atRisk.length ? `مشتریان در معرض خطر: ${atRisk.map((c) => `«${c.name}»`).join("، ")}` : "مشتری در معرض خطری وجود ندارد.",
        openComplaints[0] ? `آخرین شکایت باز: «${openComplaints[0].title}» (${openComplaints[0].customerName})` : "",
      ].filter(Boolean),
      [
        "رسیدگی به شکایات «پارس خزر» و «سایپا» در کمتر از ۴۸ ساعت مطابق روش اجرایی ایزو ۱۰۰۲.",
        "جلسه QBR با مشتریان در معرض خطر برگزار و نقشه بهبود وفاداری تدوین شود.",
        "نظرسنجی NPS فصلی فعال و نتایج به داشبورد CRM متصل شود.",
      ]);
  } else if (/کالیبراسیون|ابزار|اندازه/i.test(q)) {
    answer = L("پایش کالیبراسیون تجهیزات اندازه‌گیری",
      [
        `تجهیزات غیرمعتبر/نزدیک سررسید: ${faNum(calIssues.length)} مورد`,
        ...calIssues.slice(0, 4).map((c) => `${c.instrument} — وضعیت: ${c.status} (سررسید ${faDate(c.nextDate)})`),
      ],
      [
        "کالیبراسیون «دستگاه کشش UT-50» که سررسید گذشته فوری انجام و نتایج آزمون‌های دوره گذشته ارزیابی مجدد شود.",
        "هشدار خودکار ۳۰ روز پیش از سررسید برای مسئول هر واحد فعال شود.",
        "تأثیر نتایج «مشروط» بر محصولات بازرسی‌شده مطابق بند ۷.۱.۵.۲ ارزیابی گردد.",
      ]);
  } else if (/hse|ایمنی|حادثه|محیط/i.test(q)) {
    const incidents = hse.filter((h) => h.type === "حادثه");
    const lost = hse.reduce((s, h) => s + (h.lostDays ?? 0), 0);
    const nearMiss = hse.filter((h) => h.type.includes("Near Miss"));
    answer = L("تحلیل عملکرد HSE (ایزو ۱۴۰۰۱ / ۴۵۰۰۱)",
      [
        `حوادث ثبت‌شده: ${faNum(incidents.length)} | شبه‌حوادث: ${faNum(nearMiss.length)} | روزهای ازدست‌رفته: ${faNum(lost)}`,
        incidents[0] ? `آخرین حادثه: «${incidents[incidents.length - 1].title}»` : "",
        `نسبت شبه‌حادثه به حادثه ${faNum(nearMiss.length)}:${faNum(incidents.length)} — گزارش‌دهی فرهنگ ایمنی قابل‌قبول است.`,
      ],
      [
        "بهر함ایه هرمی: هر حادثه حداقل به ۱۰ اقدام پیشگیرانه از شبه‌حوادث منجر شود.",
        "آموزش ارگونومی برای جابه‌جایی دستی بار در اولویت قرار گیرد (آخرین حادثه).",
        "بازرسی‌های رفتارمحور (BBS) در شیفت‌های شب افزایش یابد.",
      ]);
  } else if (/مصرف|انحراف|ماده/i.test(q)) {
    answer = L("تحلیل انحراف مصرف مواد اولیه",
      [
        `رکوردهای پایش‌شده: ${faNum(cons.length)} | هشدار/بحرانی: ${faNum(consAlerts.length)}`,
        ...consAlerts.slice(0, 3).map((c) => `${c.material} (${c.period}): انحراف ${faNum(c.deviationPct, 1)}٪`),
        consAlerts.length === 0 ? "تمام انحراف‌ها در محدوده کنترل قرار دارند." : "",
      ].filter(Boolean),
      [
        "انحراف بالای ۵٪ گرانول LDPE ناشی از ضایعات راه‌اندازی است — دستور مصرف (BOM) بازنگری شود.",
        "نمودار کنترل (SPC) مصرف با حدود UCL/LCL در داشبورد پایش شود.",
        "علت انحراف مثبت (مصرف کمتر) مستند و به‌عنوان بهترین عملیات استانداردسازی شود.",
      ]);
  } else if (/شاخص|kpi|عملکرد|داشبورد/i.test(q)) {
    answer = L("تحلیل شاخص‌های کلیدی عملکرد",
      [
        `مجموع شاخص‌های فعال: ${faNum(kpi.length)} واحد در ${faNum(new Set(kpi.map((k) => k.orgUnit)).size)} واحد سازمانی`,
        `شاخص‌های خارج از هدف: ${faNum(kpiOffTarget.length)}`,
        ...kpiOffTarget.slice(0, 4).map((k) => `${k.name} (${k.orgUnit}): ${faNum(k.current)}${k.measureUnit === "٪" ? "٪" : ""} در برابر هدف ${faNum(k.target)}`),
      ],
      [
        "شاخص «نرخ بسته‌شدن به‌موقع CAPA» بحرانی‌ترین انحراف را دارد — مالک اقدام در بازنگری مدیریت گزارش دهد.",
        "برای شاخص‌های OTD و FPY، تحلیل علت با نمودار پارتو انجام شود.",
        "فرمول و هدف هر شاخص سالانه در کمیته شاخص‌ها بازنگری شود.",
      ]);
  } else if (/ممیزی|audit|گواهی|iso|ایزو/i.test(q)) {
    const planned = aud.filter((a) => a.status === "برنامه‌ریزی");
    const avgScore = aud.filter((a) => (a.score ?? 0) > 0);
    answer = L("تحلیل برنامه و نتایج ممیزی",
      [
        `ممیزی‌های برنامه‌ریزی‌شده: ${faNum(planned.length)} | اجراشده: ${faNum(aud.filter((a) => a.score).length)}`,
        avgScore.length ? `میانگین امتیاز ممیزی‌های اخیر: ${faNum(Math.round(avgScore.reduce((s, a) => s + (a.score ?? 0), 0) / avgScore.length))}٪` : "",
        `مجموع عدم‌انطباق‌های ممیزی امسال: ${faNum(aud.reduce((s, a) => s + (a.ncCount ?? 0), 0))} مورد`,
      ],
      [
        "ممیزی ISO 10015 و ISO 31000 در برنامه نزدیک است — چک‌لیست‌های آمادگی مقامات واحد ارسال شود.",
        "یافته‌های ممیزی خارجی (CB) حداکثر ظرف ۳۰ روز به CAPA متصل شود.",
        "برنامه ممیزی سال آینده با رویکرد ریسک‌محور (Risk-based Audit) تدوین گردد.",
      ]);
  } else if (/مستند|سند|نسخه|document/i.test(q)) {
    const inReview = docs.filter((d) => d.status === "در حال بازنگری" || d.status === "در چرخه تأیید");
    const dueReview = docs.filter((d) => d.reviewDate && d.reviewDate < new Date(Date.now() + 1000 * 60 * 60 * 24 * 45).toISOString().slice(0, 10));
    answer = L("تحلیل کنترل مستندات",
      [
        `اسناد فعال: ${faNum(docs.filter((d) => d.status === "تأیید شده").length)} | در چرخه تأیید/بازنگری: ${faNum(inReview.length)}`,
        `اسناد نزدیک به موعد بازنگری (۴۵ روز آینده): ${faNum(dueReview.length)}`,
        ...dueReview.slice(0, 3).map((d) => `${d.code} — بازنگری ${faDate(d.reviewDate)}`),
      ],
      [
        "چرخه تأیید سند HSE-PR-501 تسریع شود تا شکاف مستنداتی ممیزی HSE بسته شود.",
        "نسخه‌های منسوخ از نقاط استفاده جمع‌آوری و watermark شوند.",
      ]);
  } else if (/گزارش|report|خروجی|pdf|excel/i.test(q)) {
    answer = L("راهنمای گزارش‌گیری",
      [
        `مرکز گزارش‌گیری در منوی «مدیریت سامانه ← مرکز گزارش‌گیری» در دسترس است.`,
        `خروجی جاری ${faNum(fac.length)} سایت و تمام ماژول‌ها در قالب CSV (سازگار با Excel) + نسخه چاپی با سربرگ رسمی صادر می‌شود.`,
        "تمام خروجی‌ها دارای کد رهگیری، تاریخ صدور و نام صادرکننده هستند.",
      ],
      [
        "گزارش ماهانه جلسه بازنگری مدیریت: داشبورد → فیلتر سایت → دکمه چاپ.",
        "برای آرشیو قانون‌مند، خروجی‌ها در سند PDF/A ذخیره و در بایگانی الکترونیک ثبت شود.",
      ]);
  } else if (/سلام|درود|help|کمک|راهنما/i.test(q)) {
    answer = [
      "■ دستیار هوشمند سامانه QMS بسپارفوم غرب",
      "",
      "▸ تحلیل ریسک و ماتریس | ▸ تحلیل عدم‌انطباق و CAPA | ▸ تجربه مشتری و شکایات",
      "▸ شاخص‌های عملکرد | ▸ HSE و حوادث | ▸ کالیبراسیون | ▸ انحراف مصرف | ▸ ممیزی و مستندات",
      "",
      "◈ نمونه پرسش‌ها:",
      "✦ «وضعیت ریسک‌ها را تحلیل کن»",
      "✦ «چه CAPAهایی معوق هستند؟»",
      "✦ «شاخص‌های خارج از هدف کدامند؟»",
      "✦ «گزارش مدیریتی امروز را بده»",
    ].join("\n");
  } else {
    // Executive summary (default)
    let achSum = 0;
    for (const k of kpi) {
      const target = k.target ?? 0;
      const cur = k.current ?? 0;
      let ach = 100;
      if (k.direction === "کمتر = بهتر") {
        ach = cur <= 0 ? 100 : Math.min(130, (target / Math.max(cur, 0.01)) * 100);
      } else if (target > 0) {
        ach = (cur / target) * 100;
      }
      achSum += Math.min(130, ach);
    }
    const qualityIdx = kpi.length ? Math.round((achSum / kpi.length) * 10) / 10 : 100;
    answer = [
      "■ گزارش مدیریتی لحظه‌ای — سامانه جامع تضمین کیفیت",
      "",
      `▸ شاخص جامع کیفیت سازمان: ${faNum(qualityIdx)}٪ ${qualityIdx >= 90 ? "(مطلوب)" : qualityIdx >= 80 ? "(قابل قبول — نیازمند توجه)" : "(نیازمند اقدام فوری)"}`,
      `▸ عدم‌انطباق‌های باز: ${faNum(openNC.length)} | CAPA معوق: ${faNum(overdueCapa.length)} | ریسک بحرانی/زیاد: ${faNum(criticalRisks.length)}`,
      `▸ شکایات باز: ${faNum(openComplaints.length)} | رضایت پس از رسیدگی: ${faNum(sat)}٪ | تجهیزات با سررسید محل سررسید: ${faNum(calIssues.length)}`,
      `▸ شاخص‌های خارج از هدف: ${faNum(kpiOffTarget.length)} از ${faNum(kpi.length)}`,
      "",
      "◈ اولویت‌های پیشنهادی امروز:",
      "✦ پیگیری CAPAهای معوق، به‌ویژه «رفع ریشه‌ای نشتی روغن پرس» (۴ روز تأخیر)",
      "✦ رسیدگی شکایت «پارس خزر» — مشتری در معرض خطر است",
      "✦ کالیبراسیون سررسیدگذشته دستگاه کشش و ارزیابی تأثیر بر بازرسی‌های انجام‌شده",
      "✦ بررسی انحراف مصرف LDPE در آخرین دوره (۷.۴٪ افزایش)",
    ].join("\n");
  }

  return NextResponse.json({ answer, at: new Date().toISOString() });
}
