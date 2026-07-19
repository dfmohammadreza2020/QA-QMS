"use client";

import {
  LayoutDashboard, FileText, ClipboardCheck, AlertOctagon, Wrench, Gauge, Ruler,
  Scale, ShieldAlert, HardHat, Handshake, MessageSquareWarning, Users, Factory,
  Printer, Settings, History, type LucideIcon,
} from "lucide-react";

export const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard, FileText, ClipboardCheck, AlertOctagon, Wrench, Gauge, Ruler,
  Scale, ShieldAlert, HardHat, Handshake, MessageSquareWarning, Users, Factory,
  Printer, Settings, History,
};

export function DynIcon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const Icon = iconMap[name] || FileText;
  return <Icon size={size} className={className} />;
}
