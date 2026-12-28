import { redirect } from "next/navigation";
import { SettingsBoard } from "@/components/admin/settings-board";
import { formatPhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { formatZip } from "@/lib/shop-info";
import { parseClosedWeekdays } from "@/lib/slots";
import type { SystemMode } from "@/lib/features";

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/perfil");

  const [settings, services] = await Promise.all([
    prisma.setting.findUnique({ where: { id: 1 } }),
    prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const mode = settings?.systemMode === "SIMPLE" || settings?.systemMode === "CUSTOM"
    ? settings.systemMode
    : "COMPLEX";

  return (
    <SettingsBoard
      services={services.map((service) => ({ id: service.id, name: service.name }))}
      initial={{
        systemMode: mode as SystemMode,
        featureServices: settings?.featureServices ?? true,
        featureCatalog: settings?.featureCatalog ?? true,
        featureProfile: settings?.featureProfile ?? true,
        featureRequests: settings?.featureRequests ?? true,
        featureShop: settings?.featureShop ?? false,
        featureHome: settings?.featureHome ?? true,
        instagramUrl: settings?.instagramUrl ?? "",
        addressStreet: settings?.addressStreet ?? "",
        addressNumber: settings?.addressNumber ?? "",
        addressDistrict: settings?.addressDistrict ?? "",
        addressCity: settings?.addressCity ?? "",
        addressState: settings?.addressState ?? "",
        addressZip: formatZip(settings?.addressZip ?? ""),
        pixKey: settings?.pixKey ?? "",
        shopWhatsapp: settings?.shopWhatsapp ? formatPhone(settings.shopWhatsapp) : "",
        openMin: settings?.openMin ?? 480,
        closeMin: settings?.closeMin ?? 1260,
        closedWeekdays: parseClosedWeekdays(settings?.closedWeekdays ?? "0"),
        cancelCutoffHours: Math.round((settings?.cancelCutoffMin ?? 120) / 60),
        remindersEnabled: settings?.remindersEnabled ?? true,
        loyaltyEnabled: settings?.loyaltyEnabled ?? false,
        loyaltyGoal: settings?.loyaltyGoal ?? 10,
        loyaltyReward: settings?.loyaltyReward ?? "1 corte grátis",
        loyaltyServiceIds: (settings?.loyaltyServiceIds ?? "").split(",").filter(Boolean),
        loyaltyExpiryDays: settings?.loyaltyExpiryDays ?? 0,
        loyaltyCountPlan: settings?.loyaltyCountPlan ?? false,
        plansEnabled: settings?.plansEnabled ?? false,
      }}
    />
  );
}
