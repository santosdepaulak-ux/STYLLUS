import { redirect } from "next/navigation";
import { AgendaBoard } from "@/components/admin/agenda-board";
import { addDaysISO, todayISO, weekdayOfISO } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { getAdminDay } from "@/server/queries/admin";

export default async function AdminAgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ data?: string }>;
}) {
  const admin = await requireAdmin();
  if (!admin) redirect("/perfil");
  const params = await searchParams;
  const dateISO = params.data && /^\d{4}-\d{2}-\d{2}$/.test(params.data) ? params.data : todayISO();
  const day = await getAdminDay(dateISO);

  const weekday = weekdayOfISO(dateISO);
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  const monday = addDaysISO(dateISO, mondayOffset);
  const weekDates = Array.from({ length: 7 }, (_, index) => addDaysISO(monday, index));
  const week = [];
  for (const item of weekDates) {
    const data = await getAdminDay(item);
    week.push({ dateISO: item, rows: data.rows });
  }

  const [services, clients] = await Promise.all([
    prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.user.findMany({ where: { role: "CLIENT" }, orderBy: { name: "asc" } }),
  ]);

  return (
    <AgendaBoard
      dateISO={dateISO}
      rows={day.rows}
      kpis={day.kpis}
      week={week}
      services={services.map((service) => ({ id: service.id, name: service.name, priceCents: service.priceCents }))}
      clients={clients.map((client) => ({ id: client.id, name: client.name, phone: client.phone }))}
    />
  );
}
