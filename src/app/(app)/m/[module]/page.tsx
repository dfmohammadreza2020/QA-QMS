import { notFound } from "next/navigation";
import { modules } from "@/config/modules";
import ModuleManager from "@/components/module-manager";
import RiskMatrix from "@/components/risk-matrix";

export const dynamic = "force-dynamic";

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module: key } = await params;
  const def = modules[key];
  if (!def || key === "activityLogs") {
    if (key === "activityLogs") return <ModuleManager def={def} />;
    notFound();
  }
  return <ModuleManager def={def} extra={key === "risks" ? <RiskMatrix /> : undefined} />;
}
