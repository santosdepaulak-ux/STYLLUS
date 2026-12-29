import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { LoyaltyCard } from "@/components/client/loyalty-card";
import { PlanStatus } from "@/components/client/plan-status";
import { ProfilePanel } from "@/components/client/profile-panel";
import { ReminderOptIn } from "@/components/client/reminder-opt-in";
import { getLoyaltyForUser } from "@/lib/loyalty";
import { getClientPlan } from "@/lib/plans";
import { vapidPublicKey } from "@/lib/push";
import { calculateProfileStats } from "@/lib/stats";
import { todayISO, toISODate } from "@/lib/datetime";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ProfilePage() {
  const user = await requireUser();
  if (!user) redirect(await shopPath("/entrar"));

  const features = await getFeatures();
  if (user.role !== "ADMIN" && !features.profile) redirect(await shopPath("/agendar"));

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

  const [plan, loyalty] = await Promise.all([
    features.plans ? getClientPlan(user.id) : Promise.resolve(null),
    features.loyalty ? getLoyaltyForUser(user.id) : Promise.resolve(null),
  ]);

  const today = todayISO();
  const stats = calculateProfileStats(
    appointments.map((item) => ({
      status: item.status,
      dateISO: toISODate(item.date),
      priceCents: item.priceCents,
      fromPlan: Boolean(item.subscriptionId),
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
      fromPlan: Boolean(item.subscriptionId),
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
      fromPlan: Boolean(item.subscriptionId),
        status: item.status,
        cancelReason: item.cancelReason,
      }))}
      historyTotal={historyAll.length}
      pending={upcoming[0]?.status === "PENDING"}
      extras={
        <>
          {features.plans && <PlanStatus plan={plan} />}
          {loyalty && <LoyaltyCard progress={loyalty} />}
          <ReminderOptIn publicKey={vapidPublicKey()} />
        </>
      }
    />
  );
}
