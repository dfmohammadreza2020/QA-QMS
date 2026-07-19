"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Send, Bot, User, Loader2, BrainCircuit } from "lucide-react";

interface Msg { role: "user" | "ai"; text: string }

const SUGGESTIONS = [
  "گزارش مدیریتی امروز را بده",
  "وضعیت ریسک‌ها را تحلیل کن",
  "چه CAPAهایی معوق هستند؟",
  "شاخص‌های خارج از هدف کدامند؟",
  "تحلیل شکایات مشتریان",
  "وضعیت کالیبراسیون‌ها",
];

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "ai", text: "■ دستیار هوشمند QMS بسپارفوم غرب\n\nدر خدمت شما هستم؛ داده‌های زنده سامانه را تحلیل می‌کنم و پیشنهاد اقدام اصلاحی/پیشگیرانه ارائه می‌دهم.\nاز چیپ‌های زیر یا تایپ پرسش استفاده کنید." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, open]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q }),
      });
      const data = await res.json();
      setMsgs((m) => [...m, { role: "ai", text: data.answer || "پاسخی دریافت نشد." }]);
    } catch {
      setMsgs((m) => [...m, { role: "ai", text: "خطا در ارتباط با موتور تحلیل." }]);
    }
    setBusy(false);
  }

  return (
    <>
      {/* floating trigger */}
      <button onClick={() => setOpen(true)}
        className="no-print fixed bottom-6 left-6 z-40 w-14 h-14 rounded-2xl bg-gradient-to-br from-gold-400 via-gold-500 to-gold-700 text-black flex items-center justify-center shadow-[0_12px_40px_-8px_rgba(212,175,55,0.7)] pulse-gold hover:scale-105 transition-transform"
        title="دستیار هوشمند">
        <Sparkles size={24} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 40, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 40, scale: 0.96 }}
            className="no-print fixed bottom-24 left-6 z-50 w-[92vw] max-w-md h-[600px] max-h-[78vh] glass-strong gold-ring rounded-3xl flex flex-col overflow-hidden shadow-2xl">
            {/* header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--border)] bg-gradient-to-l from-gold-500/15 to-transparent">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-700 flex items-center justify-center text-black">
                <BrainCircuit size={20} />
              </div>
              <div className="flex-1">
                <div className="text-sm font-black gold-text">دستیار هوشمند کیفیت</div>
                <div className="text-[10px] text-[var(--muted)]">تحلیل لحظه‌ای داده‌ها · پیش‌بینی روند · ریشه‌یابی</div>
              </div>
              <button onClick={() => setOpen(false)} className="text-[var(--muted)] hover:text-rose-300 transition-colors"><X size={18} /></button>
            </div>

            {/* messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {msgs.map((m, i) => (
                <div key={i} className={`flex gap-2.5 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                  <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center ${m.role === "ai" ? "bg-gradient-to-br from-gold-400 to-gold-700 text-black" : "glass text-[var(--muted)]"}`}>
                    {m.role === "ai" ? <Bot size={14} /> : <User size={14} />}
                  </div>
                  <div className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-6 whitespace-pre-wrap ${
                    m.role === "ai" ? "glass rounded-tl-sm" : "bg-gold-500/15 border border-gold-500/30 rounded-tr-sm"}`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="flex gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-gold-400 to-gold-700 text-black flex items-center justify-center"><Bot size={14} /></div>
                  <div className="glass rounded-2xl rounded-tl-sm px-4 py-3 text-xs flex items-center gap-2 text-[var(--muted)]">
                    <Loader2 size={14} className="animate-spin text-gold-400" /> در حال تحلیل داده‌های سامانه…
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* suggestions */}
            <div className="px-4 pb-2 flex gap-1.5 overflow-x-auto">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => ask(s)}
                  className="shrink-0 text-[10px] glass rounded-full px-3 py-1.5 hover:text-gold-300 hover:border-gold-500/40 transition-colors">
                  {s}
                </button>
              ))}
            </div>

            {/* input */}
            <div className="p-4 border-t border-[var(--border)] flex items-center gap-2">
              <input value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") ask(input); }}
                className="field flex-1" placeholder="پرسش خود را بنویسید…" />
              <button onClick={() => ask(input)} disabled={busy}
                className="w-11 h-11 rounded-xl bg-gradient-to-br from-gold-400 to-gold-700 text-black flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-50">
                <Send size={17} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
