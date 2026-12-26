import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect("/perfil");
  const [pendingCount, features] = await Promise.all([
    prisma.appointment.count({ where: { status: "PENDING" } }),
    getFeatures(),
  ]);
  return (
    <AppShell role="ADMIN" pendingCount={pendingCount} features={features}>
      {children}
    </AppShell>
  );
}
