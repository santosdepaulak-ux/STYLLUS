import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { AttendanceReminder } from "@/components/admin/attendance-reminder";
import { AppShell } from "@/components/layout/app-shell";
import { getFeatures } from "@/lib/features";
import { getPlatformSettings } from "@/lib/platform-settings";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect(await shopPath("/perfil"));
  const [pendingCount, features, platform] = await Promise.all([
    prisma.appointment.count({ where: { status: "PENDING" } }),
    getFeatures(),
    getPlatformSettings(),
  ]);
  return (
    <AppShell role="ADMIN" pendingCount={pendingCount} features={features}>
      {platform.announcement && (
        <p className="mb-4 rounded-xl border border-blue/30 bg-blue/10 px-4 py-3 text-sm text-ink" role="status">
          <strong>Aviso do sistema:</strong> {platform.announcement}
        </p>
      )}
      <AttendanceReminder />
      {children}
    </AppShell>
  );
}
