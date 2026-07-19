"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Search, RefreshCw, Download, Pencil, Trash2, Copy, X,
  ChevronUp, ChevronDown, Database, CheckCircle2, AlertTriangle, Loader2,
} from "lucide-react";
import type { ModuleDef, FieldDef } from "@/config/modules";
import { DynIcon } from "@/lib/icons";
import { faNum, faDate, faDateTime } from "@/lib/format";
import { usePersistentValue } from "@/lib/use-persistent";

type Row = Record<string, unknown> & { id: number };

interface Site { id: number; name: string }

function useSites() {
  const [sites, setSites] = useState<Site[]>([]);
  useEffect(() => {
    fetch("/api/crud/factories").then((r) => r.json()).then((d) => {
      setSites((d.rows || []).map((f: Row) => ({ id: f.id, name: String(f.name) })));
    }).catch(() => {});
  }, []);
  return sites;
}

function Badge({ value, colors }: { value: string; colors?: Record<string, string> }) {
  const cls = colors?.[value] || "text-zinc-300 bg-zinc-500/10 border-zinc-500/30";
  return <span className={`inline-block whitespace-nowrap text-[11px] px-2.5 py-0.5 rounded-full border ${cls}`}>{value}</span>;
}

export default function ModuleManager({ def, extra }: { def: ModuleDef; extra?: React.ReactNode }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [site] = usePersistentValue("qms-site", "all");
  const [sortKey, setSortKey] = useState<string>("id");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [modal, setModal] = useState<{ mode: "add" | "edit"; row?: Row } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [toast, setToast] = useState<string>("");
  const sites = useSites();

  const siteName = useCallback((id?: unknown) => sites.find((s) => s.id === Number(id))?.name || "—", [sites]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/crud/${def.key}`);
      const data = await res.json();
      setRows(data.rows || []);
    } catch { /* noop */ }
    setLoading(false);
  }, [def.key]);

  // initial fetch — async state updates only (no synchronous setState in effect)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/crud/${def.key}`);
        const data = await res.json();
        if (!cancelled) setRows(data.rows || []);
      } catch { /* noop */ }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [def.key]);

  const hasFactory = def.fields.some((f) => f.type === "factory");

  const filtered = useMemo(() => {
    let out = rows;
    if (site !== "all" && hasFactory) out = out.filter((r) => String(r.factoryId) === site);
    if (search.trim()) {
      const q = search.trim();
      out = out.filter((r) =>
        def.fields.some((f) => f.type !== "factory" && f.type !== "password" && String(r[f.key] ?? "").includes(q)));
    }
    out = [...out].sort((a, b) => {
      const va = a[sortKey], vb = b[sortKey];
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * sortDir;
      return String(va ?? "").localeCompare(String(vb ?? ""), "fa") * sortDir;
    });
    return out;
  }, [rows, search, site, sortKey, sortDir, def.fields, hasFactory]);

  const paged = filtered.slice((page - 1) * perPage, page * perPage);
  const pages = Math.max(1, Math.ceil(filtered.length / perPage));

  const tableFields = def.fields.filter((f) => !f.hideInTable);
  const formFields = def.fields.filter((f) => !f.hideInForm && f.type !== "computed");

  // quick stats
  const stats = useMemo(() => {
    const chips: { label: string; value: number; tone: string }[] = [{ label: "کل رکوردها", value: filtered.length, tone: "text-gold-300 border-gold-500/30 bg-gold-500/10" }];
    const statusField = def.fields.find((f) => f.key === "status" && f.type === "select");
    if (statusField) {
      const counts: Record<string, number> = {};
      filtered.forEach((r) => { const v = String(r.status ?? ""); if (v) counts[v] = (counts[v] || 0) + 1; });
      Object.entries(counts).slice(0, 3).forEach(([k, v]) => {
        chips.push({ label: k, value: v, tone: statusField.colors?.[k] || "text-zinc-300 bg-zinc-500/10 border-zinc-500/30" });
      });
    }
    return chips;
  }, [filtered, def.fields]);

  function toggleSort(key: string) {
    if (sortKey === key) setSortDir((d) => (d === 1 ? -1 : 1));
    else { setSortKey(key); setSortDir(1); }
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  }

  async function save(form: Record<string, unknown>) {
    const isEdit = modal?.mode === "edit" && modal.row;
    const res = await fetch(`/api/crud/${def.key}`, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isEdit ? { ...form, id: modal!.row!.id } : form),
    });
    if (!res.ok) { const d = await res.json().catch(() => ({})); showToast(d.error || "خطا در ثبت"); return; }
    setModal(null);
    showToast(isEdit ? "ویرایش با موفقیت ثبت شد" : `${def.singular} جدید ایجاد شد`);
    load();
  }

  async function duplicate(row: Row) {
    const copy: Record<string, unknown> = { ...row };
    delete copy.id;
    if (copy.code) copy.code = `${copy.code}-کپی`;
    delete copy.createdAt;
    const res = await fetch(`/api/crud/${def.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(copy) });
    if (res.ok) { showToast("رکورد تکثیر شد"); load(); }
  }

  async function remove(row: Row) {
    const res = await fetch(`/api/crud/${def.key}`, {
      method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id }),
    });
    if (res.ok) { showToast("رکورد حذف شد"); setConfirmDelete(null); load(); }
  }

  function exportCsv() {
    const header = tableFields.map((f) => f.label);
    const lines = filtered.map((r) =>
      tableFields.map((f) => {
        const v = f.type === "factory" ? siteName(r[f.key]) : f.type === "date" ? faDate(String(r[f.key] ?? "")) : String(r[f.key] ?? "");
        return `"${v.replace(/"/g, '""')}"`;
      }).join(","));
    const csv = "\uFEFF" + [header.map((h) => `"${h}"`).join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${def.key}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    showToast("خروجی CSV صادر شد");
  }

  const readOnly = def.key === "activityLogs";

  return (
    <div className="space-y-5">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400">
            <DynIcon name={def.icon} size={22} />
          </div>
          <div>
            <h1 className="text-xl font-black">{def.title}</h1>
            <p className="text-xs text-[var(--muted)] mt-1 max-w-xl leading-5">{def.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {stats.map((s) => (
            <div key={s.label} className={`rounded-xl border px-3.5 py-2 text-center ${s.tone}`}>
              <div className="text-lg font-black leading-5">{faNum(s.value)}</div>
              <div className="text-[10px] opacity-80">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {extra}

      {/* toolbar */}
      <div className="glass rounded-2xl p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input className="field !pr-9" placeholder={`جستجو در ${def.title}…`} value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <button onClick={load} className="flex items-center gap-1.5 text-xs glass rounded-xl px-3.5 py-2.5 hover:text-gold-300 transition-colors">
          <RefreshCw size={14} /> به‌روزرسانی
        </button>
        <button onClick={exportCsv} className="flex items-center gap-1.5 text-xs glass rounded-xl px-3.5 py-2.5 hover:text-gold-300 transition-colors">
          <Download size={14} /> خروجی CSV
        </button>
        {!readOnly && (
          <button onClick={() => setModal({ mode: "add" })}
            className="flex items-center gap-1.5 text-xs rounded-xl px-4 py-2.5 bg-gradient-to-l from-gold-600 to-gold-400 text-black font-bold hover:shadow-[0_8px_30px_-8px_rgba(212,175,55,0.6)] transition-all">
            <Plus size={15} /> {def.singular} جدید
          </button>
        )}
      </div>

      {/* table */}
      <div className="glass rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-[var(--muted)] gap-3">
            <Loader2 size={20} className="animate-spin text-gold-400" /> در حال بارگذاری داده‌ها…
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-[var(--muted)]">
            <Database size={36} className="mb-3 opacity-40" />
            <span className="text-sm">رکوردی یافت نشد؛ با دکمه «{def.singular} جدید» اولین رکورد را ثبت کنید.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface)]">
                  <th className="px-4 py-3 text-right font-bold text-[var(--muted)] w-12">#</th>
                  {tableFields.map((f) => (
                    <th key={f.key} onClick={() => toggleSort(f.key)}
                      className="px-4 py-3 text-right font-bold text-[var(--muted)] cursor-pointer hover:text-gold-300 select-none whitespace-nowrap transition-colors">
                      <span className="inline-flex items-center gap-1">
                        {f.label}
                        {sortKey === f.key && (sortDir === 1 ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                      </span>
                    </th>
                  ))}
                  {!readOnly && <th className="px-4 py-3 text-right font-bold text-[var(--muted)] whitespace-nowrap">عملیات</th>}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {paged.map((row, idx) => (
                    <motion.tr key={row.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="border-b border-[var(--border)]/60 hover:bg-gold-500/[0.045] transition-colors">
                      <td className="px-4 py-3 text-[var(--muted)]">{faNum((page - 1) * perPage + idx + 1)}</td>
                      {tableFields.map((f) => (
                        <td key={f.key} className="px-4 py-3 whitespace-nowrap max-w-[280px] truncate">
                          <CellValue field={f} row={row} siteName={siteName} />
                        </td>
                      ))}
                      {!readOnly && (
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button title="ویرایش" onClick={() => setModal({ mode: "edit", row })} className="p-1.5 rounded-lg text-[var(--muted)] hover:text-gold-300 hover:bg-gold-500/10 transition-colors"><Pencil size={14} /></button>
                            <button title="تکثیر" onClick={() => duplicate(row)} className="p-1.5 rounded-lg text-[var(--muted)] hover:text-sky-300 hover:bg-sky-500/10 transition-colors"><Copy size={14} /></button>
                            <button title="حذف" onClick={() => setConfirmDelete(row)} className="p-1.5 rounded-lg text-[var(--muted)] hover:text-rose-300 hover:bg-rose-500/10 transition-colors"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      )}
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}

        {/* pagination */}
        {!loading && filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[var(--border)] text-xs text-[var(--muted)]">
            <span>نمایش {faNum(paged.length)} از {faNum(filtered.length)} رکورد</span>
            <div className="flex items-center gap-2">
              <select className="field !w-auto !py-1.5 !px-2 text-xs" value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}>
                {[10, 20, 50].map((n) => <option key={n} value={n}>{faNum(n)} رکورد</option>)}
              </select>
              <div className="flex items-center gap-1">
                {Array.from({ length: pages }).slice(0, 7).map((_, i) => (
                  <button key={i} onClick={() => setPage(i + 1)}
                    className={`w-8 h-8 rounded-lg text-xs transition-colors ${page === i + 1 ? "bg-gold-500 text-black font-black" : "glass hover:text-gold-300"}`}>
                    {faNum(i + 1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* form modal */}
      <AnimatePresence>
        {modal && (
          <ModalForm def={def} mode={modal.mode} row={modal.row} sites={sites}
            onClose={() => setModal(null)} onSave={save} />
        )}
      </AnimatePresence>

      {/* delete confirm */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={() => setConfirmDelete(null)}>
            <motion.div initial={{ scale: 0.92 }} animate={{ scale: 1 }} className="glass-strong gold-ring rounded-2xl p-6 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-3 text-rose-300 mb-4"><AlertTriangle size={22} /><b>حذف رکورد</b></div>
              <p className="text-sm text-[var(--muted)] leading-7">
                آیا از حذف «{String(confirmDelete.title ?? confirmDelete.name ?? confirmDelete.code ?? confirmDelete.id)}» اطمینان دارید؟ این عملیات در لاگ فعالیت‌ها ثبت می‌شود.
              </p>
              <div className="flex gap-2 mt-6">
                <button onClick={() => remove(confirmDelete)} className="flex-1 rounded-xl bg-rose-500/90 text-white font-bold py-2.5 text-sm hover:bg-rose-500 transition-colors">حذف قطعی</button>
                <button onClick={() => setConfirmDelete(null)} className="flex-1 rounded-xl glass py-2.5 text-sm hover:text-gold-300 transition-colors">انصراف</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }}
            className="fixed bottom-6 right-6 z-[60] flex items-center gap-2 rounded-xl bg-gold-500 text-black font-bold text-xs px-4 py-3 shadow-2xl">
            <CheckCircle2 size={16} /> {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CellValue({ field, row, siteName }: { field: FieldDef; row: Row; siteName: (id?: unknown) => string }) {
  const v = row[field.key];
  if (field.type === "factory") return <span className="text-[var(--muted)]">{siteName(v)}</span>;
  if (field.type === "date") return <span>{faDate(String(v ?? ""))}</span>;
  if (field.key === "createdAt") return <span className="text-[var(--muted)]">{v ? faDateTime(String(v)) : "—"}</span>;
  if (field.type === "select" || field.colors) return <Badge value={String(v ?? "—")} colors={field.colors} />;
  if (field.type === "computed" && typeof v === "number") return <span className="font-bold text-gold-300">{faNum(v, 1)}</span>;
  if (typeof v === "number") return <span>{faNum(v, 2)}</span>;
  return <span title={String(v ?? "")}>{String(v ?? "—")}</span>;
}

// ---------------------------------------------------------------- modal form
function ModalForm({ def, mode, row, sites, onClose, onSave }: {
  def: ModuleDef; mode: "add" | "edit"; row?: Row;
  sites: { id: number; name: string }[];
  onClose: () => void; onSave: (form: Record<string, unknown>) => void;
}) {
  const fields = def.fields.filter((f) => !f.hideInForm && f.type !== "computed");
  const [form, setForm] = useState<Record<string, unknown>>(() => {
    const init: Record<string, unknown> = {};
    fields.forEach((f) => {
      if (mode === "edit" && row) init[f.key] = f.type === "password" ? "" : row[f.key] ?? "";
      else init[f.key] = f.type === "select" ? f.options?.[0] ?? "" : f.type === "number" ? "" : "";
    });
    return init;
  });
  const [saving, setSaving] = useState(false);

  async function submit() {
    for (const f of fields) {
      if (f.required && String(form[f.key] ?? "").trim() === "") return;
    }
    setSaving(true);
    await onSave(form);
    setSaving(false);
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.94, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94, y: 16 }}
        className="glass-strong gold-ring rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400">
              <DynIcon name={def.icon} size={17} />
            </div>
            <b className="text-sm">{mode === "edit" ? `ویرایش ${def.singular}` : `ثبت ${def.singular} جدید`} — {def.title}</b>
          </div>
          <button onClick={onClose} className="text-[var(--muted)] hover:text-rose-300 transition-colors"><X size={18} /></button>
        </div>

        <div className="overflow-y-auto p-6 grid sm:grid-cols-2 gap-4">
          {fields.map((f) => (
            <label key={f.key} className={`block ${f.type === "textarea" ? "sm:col-span-2" : ""}`}>
              <span className="text-xs text-[var(--muted)] mb-1.5 block">
                {f.label} {f.required && <span className="text-rose-400">*</span>}
              </span>
              {f.type === "textarea" ? (
                <textarea className="field min-h-[84px]" value={String(form[f.key] ?? "")} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} placeholder={f.placeholder} />
              ) : f.type === "select" ? (
                <select className="field" value={String(form[f.key] ?? "")} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
                  {(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : f.type === "factory" ? (
                <select className="field" value={String(form[f.key] ?? "")} onChange={(e) => setForm({ ...form, [f.key]: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">— انتخاب سایت —</option>
                  {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              ) : f.type === "number" ? (
                <input type="number" step="any" className="field" value={String(form[f.key] ?? "")} onChange={(e) => setForm({ ...form, [f.key]: e.target.value === "" ? null : Number(e.target.value) })} placeholder={f.placeholder} />
              ) : f.type === "date" ? (
                <input type="date" className="field" value={String(form[f.key] ?? "")} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              ) : (
                <input type={f.type === "password" ? "password" : "text"} className="field" value={String(form[f.key] ?? "")} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} placeholder={f.placeholder} />
              )}
            </label>
          ))}
        </div>

        <div className="flex items-center gap-2 px-6 py-4 border-t border-[var(--border)]">
          <button onClick={submit} disabled={saving}
            className="flex-1 rounded-xl bg-gradient-to-l from-gold-600 to-gold-400 text-black font-black py-3 text-sm flex items-center justify-center gap-2 hover:shadow-[0_8px_30px_-8px_rgba(212,175,55,0.6)] transition-all disabled:opacity-60">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
            {mode === "edit" ? "ثبت تغییرات" : "ایجاد رکورد"}
          </button>
          <button onClick={onClose} className="flex-1 rounded-xl glass py-3 text-sm hover:text-gold-300 transition-colors">انصراف</button>
        </div>
      </motion.div>
    </motion.div>
  );
}
