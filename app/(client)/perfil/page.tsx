import { redirect } from "next/navigation";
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
    .filter((item) => item.status === "SCHEDULED" && toISODate(item.date) >= today)
    .map((item) => ({
      id: item.id,
      dateISO: toISODate(item.date),
      startMin: item.startMin,
      serviceName: item.service.name,
      priceCents: item.priceCents,
    }));

  const historyAll = appointments
    .filter((item) => item.status !== "SCHEDULED")
    .sort((a, b) => toISODate(b.date).localeCompare(toISODate(a.date)) || b.startMin - a.startMin);

  return (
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
    />
  );
}
