import { prisma } from "@/lib/prisma";

export type SystemMode = "COMPLEX" | "SIMPLE" | "CUSTOM";

export type FeatureSet = {
  mode: SystemMode;
  services: boolean;
  catalog: boolean;
  profile: boolean;
  requests: boolean;
  shop: boolean;
  loyalty: boolean;
  plans: boolean;
  home: boolean;
};

const DEFAULTS: FeatureSet = {
  mode: "COMPLEX",
  services: true,
  catalog: true,
  profile: true,
  requests: true,
  shop: false,
  loyalty: false,
  plans: false,
  home: true,
};

function asMode(value: string): SystemMode {
  if (value === "SIMPLE" || value === "CUSTOM") return value;
  return "COMPLEX";
}

export function resolveFeatures(row: {
  systemMode: string;
  featureServices: boolean;
  featureCatalog: boolean;
  featureProfile: boolean;
  featureRequests: boolean;
  featureShop: boolean;
  loyaltyEnabled?: boolean;
  plansEnabled?: boolean;
  featureHome?: boolean;
} | null): FeatureSet {
  if (!row) return DEFAULTS;
  const mode = asMode(row.systemMode);
  const extras = {
    shop: row.featureShop,
    loyalty: row.loyaltyEnabled ?? false,
    plans: row.plansEnabled ?? false,
  };
  if (mode === "SIMPLE") {
    return {
      mode,
      services: true,
      catalog: false,
      profile: false,
      requests: true,
      home: false,
      ...extras,
    };
  }
  if (mode === "CUSTOM") {
    return {
      mode,
      services: row.featureServices,
      catalog: row.featureCatalog,
      profile: row.featureProfile,
      requests: row.featureRequests,
      home: row.featureHome ?? true,
      ...extras,
    };
  }
  return { ...DEFAULTS, mode: "COMPLEX", ...extras };
}

export async function getFeatures(): Promise<FeatureSet> {
  const row = await prisma.setting.findUnique({ where: { id: 1 } });
  return resolveFeatures(row);
}
