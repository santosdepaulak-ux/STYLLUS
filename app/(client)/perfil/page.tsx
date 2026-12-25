import { redirect } from "next/navigation";
import { AdminDesk } from "@/components/admin/admin-desk";
import { ProfilePanel } from "@/components/client/profile-panel";
import { calculateProfileStats } from "@/lib/stats";
import { todayISO, toISODate } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ProfilePage() {
  const user = await requireUser();
  if (!user) redirect("/entrar");

  const appointments = await prisma.appointment.findMany({
    where: { userId: user.id },
    include: { service: true },
    orderBy: [{ date: "asc" }, { startMin: "asc" }],
  });

  const today = todayISO();
  const stats = calculateProfileStats(
    appointments.map((item) => ({
      status: item.status,
      dateISO: toISODate(item.date),
      priceCents: item.priceCents,
    })),
    today,
  );

  const upcoming = appointments
    .filter((item) => (item.status === "SCHEDULED" || item.status === "PENDING") && toISODate(item.date) >= today)
    .map((item) => ({
      id: item.id,
      dateISO: toISODate(item.date),
      startMin: item.startMin,
      serviceName: item.service.name,
      priceCents: item.priceCents,
      status: item.status === "PENDING" ? "PENDING" as const : "SCHEDULED" as const,
    }));

  const historyAll = appointments
    .filter((item) => item.status !== "SCHEDULED" && item.status !== "PENDING")
    .sort((a, b) => toISODate(b.date).localeCompare(toISODate(a.date)) || b.startMin - a.startMin);

  const adminDesk = user.role === "ADMIN" ? await loadAdminDesk(today) : null;

  return (
    <div className="space-y-6">
      {adminDesk && <AdminDesk {...adminDesk} />}
    <ProfilePanel
      name={user.name}
      phone={user.phone}
      stats={stats}
      nextAppointment={upcoming[0] ?? null}
      upcoming={upcoming}
      history={historyAll.slice(0, 8).map((item) => ({
        id: item.id,
        dateISO: toISODate(item.date),
        startMin: item.startMin,
        serviceName: item.service.name,
        priceCents: item.priceCents,
        status: item.status,
      }))}
      historyTotal={historyAll.length}
      pending={upcoming[0]?.status === "PENDING"}
    />
    </div>
  );
}

async function loadAdminDesk(today: string) {
  const [requests, appointments, daysOff, blockedSlots] = await Promise.all([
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
    prisma.dayOff.findMany({
      where: { date: { gte: new Date(`${today}T00:00:00.000Z`) } },
      orderBy: { date: "asc" },
    }),
    prisma.blockedSlot.findMany({
      where: { date: { gte: new Date(`${today}T00:00:00.000Z`) } },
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

  return {
    requests: requests.map(mapItem),
    appointments: appointments.map(mapItem),
    daysOff: daysOff.map((item) => toISODate(item.date)),
    blockedSlots: blockedSlots.map((item) => ({ dateISO: toISODate(item.date), startMin: item.startMin })),
  };
}
