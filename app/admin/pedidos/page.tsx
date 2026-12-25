import { redirect } from "next/navigation";
import { RequestsBoard } from "@/components/admin/requests-board";
import { todayISO, toISODate } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminPedidosPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/perfil");

  const today = todayISO();
  const [requests, appointments] = await Promise.all([
    prisma.appointment.findMany({
      where: { status: "PENDING" },
      include: { user: true, service: true },
      orderBy: [{ date: "asc" }, { startMin: "asc" }],
    }),
    prisma.appointment.findMany({
      where: { status: "SCHEDULED", date: { gte: new Date(`${today}T00:00:00.000Z`) } },
      include: { user: true, service: true },
      orderBy: [{ date: "asc" }, { startMin: "asc" }],
    }),
  ]);

  const mapItem = (item: (typeof requests)[number]) => ({
    id: item.id,
    dateISO: toISODate(item.date),
    startMin: item.startMin,
    clientName: item.user.name,
    clientPhone: item.user.phone,
    serviceName: item.service.name,
    priceCents: item.priceCents,
    note: item.note,
    status: item.status === "PENDING" ? "PENDING" as const : "SCHEDULED" as const,
  });

  return <RequestsBoard requests={requests.map(mapItem)} appointments={appointments.map(mapItem)} />;
}
