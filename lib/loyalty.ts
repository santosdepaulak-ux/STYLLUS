import { toISODate, zonedStart } from "@/lib/datetime";
import { loyaltyProgress, type LoyaltyConfig, type LoyaltyProgress } from "@/lib/loyalty-rules";
import { splitIds } from "@/lib/plan-rules";
import { prisma } from "@/lib/prisma";

export async function getLoyaltyConfig(): Promise<LoyaltyConfig | null> {
  const row = await prisma.setting.findUnique({ where: { id: 1 } });
  if (!row?.loyaltyEnabled) return null;
  return {
    goal: row.loyaltyGoal,
    reward: row.loyaltyReward,
    serviceIds: splitIds(row.loyaltyServiceIds),
    expiryDays: row.loyaltyExpiryDays,
    countPlan: row.loyaltyCountPlan,
  };
}

export async function getLoyaltyForUsers(
  userIds: string[],
  config: LoyaltyConfig,
  now: Date = new Date(),
): Promise<Map<string, LoyaltyProgress>> {
  if (userIds.length === 0) return new Map();
  const [visits, redemptions] = await Promise.all([
    prisma.appointment.findMany({
      where: { userId: { in: userIds }, status: "DONE" },
      select: { userId: true, serviceId: true, date: true, startMin: true, subscriptionId: true },
    }),
    prisma.loyaltyRedemption.findMany({
      where: { userId: { in: userIds } },
      orderBy: { createdAt: "desc" },
      select: { userId: true, createdAt: true, lastVisitAt: true },
    }),
  ]);
  const lastRedemption = new Map<string, Date>();
  for (const item of redemptions) {
    if (!lastRedemption.has(item.userId)) lastRedemption.set(item.userId, item.lastVisitAt ?? item.createdAt);
  }
  const result = new Map<string, LoyaltyProgress>();
  for (const userId of userIds) {
    const own = visits
      .filter((visit) => visit.userId === userId)
      .map((visit) => ({
        serviceId: visit.serviceId,
        startsAt: zonedStart(toISODate(visit.date), visit.startMin),
        fromPlan: Boolean(visit.subscriptionId),
      }));
    result.set(userId, loyaltyProgress(config, own, lastRedemption.get(userId) ?? null, now));
  }
  return result;
}

export async function getLoyaltyForUser(userId: string): Promise<LoyaltyProgress | null> {
  const config = await getLoyaltyConfig();
  if (!config) return null;
  const map = await getLoyaltyForUsers([userId], config);
  return map.get(userId) ?? null;
}
