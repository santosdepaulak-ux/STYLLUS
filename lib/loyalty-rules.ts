export type LoyaltyConfig = {
  goal: number;
  reward: string;
  serviceIds: string[];
  expiryDays: number;
  countPlan: boolean;
};

export type LoyaltyVisit = {
  serviceId: string;
  startsAt: Date;
  fromPlan: boolean;
};

export type LoyaltyProgress = {
  stamps: number;
  goal: number;
  reward: string;
  rewardReady: boolean;
  earnedThrough: Date | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function loyaltyProgress(
  config: LoyaltyConfig,
  visits: LoyaltyVisit[],
  lastRedemptionAt: Date | null,
  now: Date = new Date(),
): LoyaltyProgress {
  const oldest = config.expiryDays > 0 ? new Date(now.getTime() - config.expiryDays * DAY_MS) : null;
  const counted = visits.filter((visit) => {
    if (config.serviceIds.length > 0 && !config.serviceIds.includes(visit.serviceId)) return false;
    if (visit.fromPlan && !config.countPlan) return false;
    if (lastRedemptionAt && visit.startsAt <= lastRedemptionAt) return false;
    if (oldest && visit.startsAt < oldest) return false;
    return true;
  }).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const goal = Math.max(1, config.goal);
  return {
    stamps: Math.min(counted.length, goal),
    goal,
    reward: config.reward,
    rewardReady: counted.length >= goal,
    earnedThrough: counted.length >= goal ? counted[goal - 1].startsAt : null,
  };
}
