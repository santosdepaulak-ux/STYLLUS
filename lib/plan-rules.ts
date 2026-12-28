export type PlanSubscription = {
  status: string;
  endsAt: Date | null;
  usesLimit: number;
  serviceIds: string;
};

export function splitIds(value: string): string[] {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export function isSubscriptionActive(subscription: PlanSubscription, now: Date = new Date()): boolean {
  return subscription.status === "ACTIVE" && Boolean(subscription.endsAt) && subscription.endsAt! > now;
}

export function remainingUses(subscription: PlanSubscription, used: number): number | null {
  if (subscription.usesLimit <= 0) return null;
  return Math.max(0, subscription.usesLimit - used);
}

export function planCoversService(
  subscription: PlanSubscription,
  serviceId: string,
  used: number,
  now: Date = new Date(),
): boolean {
  if (!isSubscriptionActive(subscription, now)) return false;
  const ids = splitIds(subscription.serviceIds);
  if (ids.length > 0 && !ids.includes(serviceId)) return false;
  const left = remainingUses(subscription, used);
  return left === null || left > 0;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}
