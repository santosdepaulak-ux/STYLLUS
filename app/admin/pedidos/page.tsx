import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { RequestsBoard } from "@/components/admin/requests-board";
import { toISODate } from "@/lib/datetime";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminPedidosPage() {
  const admin = await requireAdmin();
  if (!admin) redirect(await shopPath("/perfil"));
  const features = await getFeatures();
  if (!features.requests) redirect(await shopPath("/admin/agenda"));

  const requests = await prisma.appointment.findMany({
    where: { status: "PENDING" },
    include: { user: true, service: true },
    orderBy: [{ date: "asc" }, { startMin: "asc" }],
  });

  return (
    <RequestsBoard
      requests={requests.map((item) => ({
        id: item.id,
        dateISO: toISODate(item.date),
        startMin: item.startMin,
        clientName: item.user.name,
        clientPhone: item.user.phone,
        serviceName: item.service.name,
        priceCents: item.priceCents,
        note: item.note,
      }))}
    />
  );
}
