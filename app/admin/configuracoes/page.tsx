import { SUPPORT_WHATSAPP, getCurrentShop, shopAccess, shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { BrandBoard } from "@/components/admin/brand-board";
import { SettingsBoard } from "@/components/admin/settings-board";
import { formatShortDate, todayISO } from "@/lib/datetime";
import { formatPhone, whatsappHref } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { formatZip } from "@/lib/shop-info";
import { parseClosedWeekdays } from "@/lib/slots";
import type { SystemMode } from "@/lib/features";

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect(await shopPath("/perfil"));

  const [settings, services] = await Promise.all([
    prisma.setting.findUnique({ where: { id: 1 } }),
    prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const mode = settings?.systemMode === "SIMPLE" || settings?.systemMode === "CUSTOM"
    ? settings.systemMode
    : "COMPLEX";

  const shop = await getCurrentShop();
  const until = shop.accessUntil ? formatShortDate(todayISO(shop.accessUntil)) : "";
  const accessLabel = !shop.accessUntil
    ? "Acesso liberado."
    : shopAccess(shop) === "trial"
      ? `Teste grátis até ${until}.`
      : `Mensalidade em dia até ${until}.`;

  return (
    <SettingsBoard
      brand={
        <BrandBoard
          slug={shop.slug}
          name={shop.name}
          logoUrl={shop.logoUrl}
          brandColor={shop.brandColor}
          accentColor={shop.accentColor}
          accessLabel={accessLabel}
          supportHref={whatsappHref(SUPPORT_WHATSAPP, `Olá! Sou da barbearia ${shop.name} e preciso de ajuda com o sistema.`)}
        />
      }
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
