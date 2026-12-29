import { PlatformBoard, PlatformLogin } from "@/components/platform/platform-board";
import { formatShortDate, todayISO } from "@/lib/datetime";
import { formatPhone, whatsappHref } from "@/lib/phone";
import { isPlatformAdmin, platformConfigured } from "@/lib/platform-auth";
import { platformDb } from "@/lib/prisma";
import { requestShop, shopAccess } from "@/lib/tenant";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plataforma", robots: { index: false } };

const date = (value: Date | null) => (value ? formatShortDate(todayISO(value)) : null);

export default async function PlatformPage() {
  if ((await requestShop()).slug) notFound();
  if (!(await isPlatformAdmin())) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-10">
        <PlatformLogin configured={platformConfigured()} />
      </main>
    );
  }
  const [shops, clients, appointments] = await Promise.all([
    platformDb.shop.findMany({ orderBy: { createdAt: "desc" } }),
    platformDb.user.groupBy({ by: ["shopId"], where: { role: "CLIENT" }, _count: { _all: true } }),
    platformDb.appointment.groupBy({ by: ["shopId"], _count: { _all: true } }),
  ]);
  const clientCount = new Map(clients.map((row) => [row.shopId, row._count._all]));
  const appointmentCount = new Map(appointments.map((row) => [row.shopId, row._count._all]));
  return (
    <PlatformBoard
      shops={shops.map((shop) => ({
        id: shop.id,
        slug: shop.slug,
        name: shop.name,
        owner: `${shop.ownerName} · ${formatPhone(shop.ownerPhone)}`,
        whatsapp: shop.ownerPhone ? whatsappHref(shop.ownerPhone, `Olá, ${shop.ownerName.split(" ")[0]}! Sou do suporte do sistema da ${shop.name}.`) : null,
        access: shopAccess(shop),
        until: date(shop.accessUntil),
        lastPaid: date(shop.lastPaidAt),
        clients: clientCount.get(shop.id) ?? 0,
        appointments: appointmentCount.get(shop.id) ?? 0,
      }))}
    />
  );
}
