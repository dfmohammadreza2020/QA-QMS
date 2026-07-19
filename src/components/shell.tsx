"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Sun, Moon, Building2, ChevronDown, Menu, X, ShieldCheck } from "lucide-react";
import { navGroups, hrefFor } from "@/config/modules";
import { DynIcon } from "@/lib/icons";
import { usePersistentValue } from "@/lib/use-persistent";

interface ShellProps {
  user: { id: number; name: string; role: string; username: string };
  sites: { id: number; name: string; code: string }[];
  children: ReactNode;
}

export default function Shell({ user, sites, children }: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  // external-store sync via useSyncExternalStore (no effects needed)
  const [themeRaw, setTheme] = usePersistentValue("qms-theme", "dark");
  const theme = (themeRaw === "light" ? "light" : "dark") as "dark" | "light";
  const [site, setSite] = usePersistentValue("qms-site", "all");
  const [mobileOpen, setMobileOpen] = useState(false);

  // side effect only mutates the DOM attribute (no setState)
  useEffect(() => {
    document.documentElement.dataset.theme = theme === "light" ? "light" : "";
  }, [theme]);

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

  function changeSite(v: string) {
    setSite(v);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebar = (
    <aside className="h-full flex flex-col w-[264px] shrink-0 border-l border-[var(--border)] bg-[var(--bg2)]/80 backdrop-blur-xl">
      <div className="p-5 flex items-center gap-3 border-b border-[var(--border)]">
        <div className="relative w-11 h-11 rounded-xl overflow-hidden gold-ring shrink-0">
          <Image src="/images/logo.png" alt="لوگو" fill className="object-cover" />
        </div>
        <div className="min-w-0">
          <div className="gold-text font-black text-sm truncate">بسپارفوم غرب</div>
          <div className="text-[10px] text-[var(--muted)]">سامانه جامع تضمین کیفیت</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {navGroups.map((g) => (
          <div key={g.label}>
            <div className="text-[10px] font-bold text-[var(--muted)] tracking-widest px-3 mb-2">{g.label}</div>
            <div className="space-y-0.5">
              {g.items.map((item) => {
                const href = hrefFor(item.key);
                const active = pathname === href;
                return (
                  <Link key={item.key} href={href} onClick={() => setMobileOpen(false)}
                    className={`group flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-all ${
                      active
                        ? "bg-gradient-to-l from-gold-500/20 to-gold-500/5 text-gold-300 border border-gold-500/30 shadow-[inset_0_0_20px_-10px_rgba(212,175,55,0.5)]"
                        : "text-[var(--text)]/70 hover:text-gold-300 hover:bg-[var(--surface)] border border-transparent"
                    }`}>
                    <span className={`${active ? "text-gold-400" : "text-[var(--muted)] group-hover:text-gold-400"} transition-colors`}>
                      <DynIcon name={item.icon} size={17} />
                    </span>
                    {item.title}
                    {active && <span className="mr-auto w-1.5 h-1.5 rounded-full bg-gold-400 pulse-gold" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-[var(--border)]">
        <div className="glass rounded-xl p-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gold-400 to-gold-700 flex items-center justify-center text-black font-black text-sm shrink-0">
            {user.name.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold truncate">{user.name}</div>
            <div className="text-[10px] text-gold-400">{user.role}</div>
          </div>
          <button onClick={logout} title="خروج" className="text-[var(--muted)] hover:text-rose-300 transition-colors">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen ambient flex">
      {/* desktop sidebar */}
      <div className="hidden lg:block sticky top-0 h-screen">{sidebar}</div>

      {/* mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute right-0 top-0 h-full">{sidebar}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* header */}
        <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/70 backdrop-blur-xl">
          <div className="px-4 lg:px-8 h-16 flex items-center gap-3">
            <button className="lg:hidden text-[var(--muted)]" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
            <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
              <ShieldCheck size={15} className="text-gold-500" />
              <span className="hidden sm:inline">ISO 9001 · 14001 · 45001 · 10002 · 31000</span>
            </div>

            <div className="mr-auto flex items-center gap-2">
              {/* global site selector */}
              <div className="relative">
                <Building2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gold-500 pointer-events-none" />
                <select value={site} onChange={(e) => changeSite(e.target.value)}
                  className="field !py-2 !pr-9 !pl-8 text-xs !rounded-full appearance-none cursor-pointer min-w-[150px]">
                  <option value="all">همه سایت‌ها</option>
                  {sites.map((s) => <option key={s.id} value={String(s.id)}>{s.name}</option>)}
                </select>
                <ChevronDown size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none" />
              </div>

              <button onClick={toggleTheme} title="تغییر تم"
                className="w-9 h-9 rounded-full glass flex items-center justify-center text-gold-400 hover:scale-105 transition-transform">
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              <button className="lg:hidden" onClick={() => setMobileOpen(false)}><X size={0} className="hidden" /></button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 lg:px-8 py-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
