import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/db";
import { factories } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import Shell from "@/components/shell";
import AIAssistant from "@/components/ai-assistant";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) redirect("/login");

  let sites: { id: number; name: string; code: string }[] = [];
  try {
    sites = (await db.select().from(factories)).map((f) => ({ id: f.id, name: f.name, code: f.code }));
  } catch { /* before first push */ }

  return (
    <Shell user={user} sites={sites}>
      {children}
      <AIAssistant />
    </Shell>
  );
}
