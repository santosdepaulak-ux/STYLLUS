import { todayISO, toISODate } from "@/lib/datetime";
import { getLoyaltyConfig, getLoyaltyForUsers } from "@/lib/loyalty";
import { prisma } from "@/lib/prisma";

export type ClientReportRow = {
  id: string;
  name: string;
  phone: string;
  visits: number;
  noShows: number;
  spentCents: number;
  lastVisitISO: string | null;
  daysAway: number | null;
  nextISO: string | null;
  planName: string | null;
  loyalty: { stamps: number; goal: number; rewardReady: boolean; reward: string } | null;
};

function daysBetween(fromISO: string, toISO: string) {
  return Math.round((Date.parse(`${toISO}T00:00:00Z`) - Date.parse(`${fromISO}T00:00:00Z`)) / 86_400_000);
}

export async function getClientReport(): Promise<ClientReportRow[]> {
  const today = todayISO();
  const [clients, appointments, orders, subscriptions, loyaltyConfig] = await Promise.all([
    prisma.user.findMany({ where: { role: "CLIENT" }, orderBy: { name: "asc" } }),
    prisma.appointment.findMany({
      where: { status: { in: ["DONE", "NO_SHOW", "SCHEDULED", "PENDING"] } },
      select: { userId: true, status: true, date: true, priceCents: true },
    }),
    prisma.shopOrder.findMany({ where: { status: "PAID" }, select: { userId: true, priceCents: true } }),
    prisma.subscription.findMany({
      where: { status: { in: ["ACTIVE", "EXPIRED", "CANCELED"] }, paidAt: { not: null } },
      select: { userId: true, priceCents: true, status: true, planName: true, endsAt: true },
    }),
    getLoyaltyConfig(),
  ]);
  const loyalty = loyaltyConfig
    ? await getLoyaltyForUsers(clients.map((client) => client.id), loyaltyConfig)
    : new Map();
  const now = new Date();

  return clients.map((client) => {
    const own = appointments.filter((item) => item.userId === client.id);
    const done = own.filter((item) => item.status === "DONE");
    const lastVisitISO = done.map((item) => toISODate(item.date)).sort().at(-1) ?? null;
    const nextISO = own
      .filter((item) => (item.status === "SCHEDULED" || item.status === "PENDING") && toISODate(item.date) >= today)
      .map((item) => toISODate(item.date))
      .sort()[0] ?? null;
    const ownSubscriptions = subscriptions.filter((item) => item.userId === client.id);
    const activePlan = ownSubscriptions.find((item) => item.status === "ACTIVE" && item.endsAt && item.endsAt > now);
    const progress = loyalty.get(client.id);
    return {
      id: client.id,
      name: client.name,
      phone: client.phone,
      visits: done.length,
      noShows: own.filter((item) => item.status === "NO_SHOW").length,
      spentCents:
        done.reduce((total, item) => total + item.priceCents, 0) +
        orders.filter((item) => item.userId === client.id).reduce((total, item) => total + item.priceCents, 0) +
        ownSubscriptions.reduce((total, item) => total + item.priceCents, 0),
      lastVisitISO,
      daysAway: lastVisitISO ? Math.max(0, daysBetween(lastVisitISO, today)) : null,
      nextISO,
      planName: activePlan?.planName ?? null,
      loyalty: progress
        ? { stamps: progress.stamps, goal: progress.goal, rewardReady: progress.rewardReady, reward: progress.reward }
        : null,
    };
  });
}
