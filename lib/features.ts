import { prisma } from "@/lib/prisma";

export type SystemMode = "COMPLEX" | "SIMPLE" | "CUSTOM";

export type FeatureSet = {
  mode: SystemMode;
  services: boolean;
  catalog: boolean;
  profile: boolean;
  requests: boolean;
  shop: boolean;
};

const DEFAULTS: FeatureSet = {
  mode: "COMPLEX",
  services: true,
  catalog: true,
  profile: true,
  requests: true,
  shop: false,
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
} | null): FeatureSet {
  if (!row) return DEFAULTS;
  const mode = asMode(row.systemMode);
  if (mode === "SIMPLE") {
    return {
      mode,
      services: false,
      catalog: false,
      profile: true,
      requests: false,
      shop: row.featureShop,
    };
  }
  if (mode === "CUSTOM") {
    return {
      mode,
      services: row.featureServices,
      catalog: row.featureCatalog,
      profile: row.featureProfile,
      requests: row.featureRequests,
      shop: row.featureShop,
    };
  }
  return { ...DEFAULTS, mode: "COMPLEX", shop: row.featureShop };
}

export async function getFeatures(): Promise<FeatureSet> {
  const row = await prisma.setting.findUnique({ where: { id: 1 } });
  return resolveFeatures(row);
}
