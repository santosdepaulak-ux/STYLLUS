import { cache } from "react";
import type { PlatformSetting } from "@prisma/client";
import { platformDb } from "@/lib/prisma";
import { TRIAL_DAYS } from "@/lib/tenant";

const DEFAULTS: PlatformSetting = {
  id: "main",
  defaultFeeCents: 0,
  monthlyCostCents: 0,
  trialDays: TRIAL_DAYS,
  signupsOpen: true,
  announcement: "",
};

export const getPlatformSettings = cache(async (): Promise<PlatformSetting> => {
  return (await platformDb.platformSetting.findUnique({ where: { id: "main" } })) ?? DEFAULTS;
});
