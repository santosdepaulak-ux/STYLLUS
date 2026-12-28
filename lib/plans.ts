import { isSubscriptionActive, planCoversService, remainingUses, splitIds } from "@/lib/plan-rules";
import { prisma } from "@/lib/prisma";

const USED_STATUSES = ["PENDING", "SCHEDULED", "DONE", "NO_SHOW"] as const;

export type ClientPlan = {
  id: string;
  planName: string;
  status: string;
  paymentMethod: string;
  endsAt: string | null;
  usesLimit: number;
  used: number;
  remaining: number | null;
  serviceIds: string[];
  active: boolean;
};

export async function expireSubscriptions(now: Date = new Date()) {
  await prisma.subscription.updateMany({
    where: { status: "ACTIVE", endsAt: { lte: now } },
    data: { status: "EXPIRED" },
  });
}

export async function countPlanUses(subscriptionId: string, ignoreAppointmentId?: string) {
  return prisma.appointment.count({
    where: {
      subscriptionId,
      status: { in: [...USED_STATUSES] },
      ...(ignoreAppointmentId ? { id: { not: ignoreAppointmentId } } : {}),
    },
  });
}

export async function getClientPlan(userId: string, now: Date = new Date()): Promise<ClientPlan | null> {
  await expireSubscriptions(now);
  const subscription = await prisma.subscription.findFirst({
    where: { userId, status: { in: ["ACTIVE", "PENDING"] } },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
  if (!subscription) return null;
  const used = await countPlanUses(subscription.id);
  return {
    id: subscription.id,
    planName: subscription.planName,
    status: subscription.status,
    paymentMethod: subscription.paymentMethod,
    endsAt: subscription.endsAt ? subscription.endsAt.toISOString() : null,
    usesLimit: subscription.usesLimit,
    used,
    remaining: remainingUses(subscription, used),
    serviceIds: splitIds(subscription.serviceIds),
    active: isSubscriptionActive(subscription, now),
  };
}

export async function findCoveringSubscription(
  userId: string,
  serviceId: string,
  now: Date = new Date(),
  ignoreAppointmentId?: string,
) {
  const plansEnabled = await prisma.setting.findUnique({ where: { id: 1 }, select: { plansEnabled: true } });
  if (!plansEnabled?.plansEnabled) return null;
  await expireSubscriptions(now);
  const subscriptions = await prisma.subscription.findMany({
    where: { userId, status: "ACTIVE" },
    orderBy: { endsAt: "asc" },
  });
  for (const subscription of subscriptions) {
    const used = await countPlanUses(subscription.id, ignoreAppointmentId);
    if (planCoversService(subscription, serviceId, used, now)) return subscription;
  }
  return null;
}
