import { redirect } from "next/navigation";
import { ProfilePanel } from "@/components/client/profile-panel";
import { calculateProfileStats } from "@/lib/stats";
import { todayISO, toISODate } from "@/lib/datetime";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ProfilePage() {
  const user = await requireUser();
  if (!user) redirect("/entrar");

  if (user.role !== "ADMIN") {
    const features = await getFeatures();
    if (!features.profile) redirect("/agendar");
  }

  if (user.role === "ADMIN") {
    return (
      <ProfilePanel
        mode="admin"
        name={user.name}
        phone={user.phone}
        stats={{ cutsMonth: 0, cutsYear: 0, spendMonthCents: 0, spendYearCents: 0 }}
        nextAppointment={null}
        upcoming={[]}
        history={[]}
        historyTotal={0}
      />
    );
  }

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

  return (
    <ProfilePanel
      mode="client"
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
        cancelReason: item.cancelReason,
      }))}
      historyTotal={historyAll.length}
      pending={upcoming[0]?.status === "PENDING"}
    />
  );
}
