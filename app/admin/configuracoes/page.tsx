import { redirect } from "next/navigation";
import { SettingsBoard } from "@/components/admin/settings-board";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import type { SystemMode } from "@/lib/features";

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/perfil");

  const settings = await prisma.setting.findUnique({ where: { id: 1 } });
  const mode = settings?.systemMode === "SIMPLE" || settings?.systemMode === "CUSTOM"
    ? settings.systemMode
    : "COMPLEX";

  return (
    <SettingsBoard
      initial={{
        systemMode: mode as SystemMode,
        featureServices: settings?.featureServices ?? true,
        featureCatalog: settings?.featureCatalog ?? true,
        featureProfile: settings?.featureProfile ?? true,
        featureRequests: settings?.featureRequests ?? true,
        featureShop: settings?.featureShop ?? false,
        pixKey: settings?.pixKey ?? "",
      }}
    />
  );
}
