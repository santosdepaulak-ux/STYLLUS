import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { ServicesBoard } from "@/components/admin/services-board";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminServicesPage() {
  const admin = await requireAdmin();
  if (!admin) redirect(await shopPath("/perfil"));
  const features = await getFeatures();
  if (!features.services) redirect(await shopPath("/admin/configuracoes"));

  const services = await prisma.service.findMany({
    orderBy: { sortOrder: "asc" },
  });

  return (
    <ServicesBoard
      services={services.map((service) => ({
        id: service.id,
        name: service.name,
        description: service.description,
        priceCents: service.priceCents,
        durationMin: service.durationMin,
        active: service.active,
        icon: service.icon,
      }))}
    />
  );
}
