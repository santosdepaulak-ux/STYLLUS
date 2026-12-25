import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect("/perfil");
  const pendingCount = await prisma.appointment.count({ where: { status: "PENDING" } });
  return (
    <AppShell role="ADMIN" pendingCount={pendingCount}>
      {children}
    </AppShell>
  );
}
