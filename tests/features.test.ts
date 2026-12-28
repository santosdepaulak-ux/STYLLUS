import { describe, expect, it } from "vitest";
import { resolveFeatures } from "../lib/features";

const base = {
  systemMode: "COMPLEX",
  featureServices: true,
  featureCatalog: false,
  featureProfile: false,
  featureRequests: false,
  featureShop: true,
};

describe("system modes", () => {
  it("keeps the full system in complex mode and still respects the shop switch", () => {
    expect(resolveFeatures(base)).toMatchObject({
      mode: "COMPLEX",
      services: true,
      catalog: true,
      profile: true,
      requests: true,
      shop: true,
      home: true,
    });
  });

  it("limits simple mode to the agenda and keeps service choice and approval", () => {
    expect(resolveFeatures({ ...base, systemMode: "SIMPLE", featureShop: false })).toMatchObject({
      services: true,
      catalog: false,
      profile: false,
      requests: true,
      shop: false,
      home: false,
    });
  });

  it("uses the custom switches", () => {
    expect(resolveFeatures({ ...base, systemMode: "CUSTOM", featureHome: false })).toMatchObject({
      services: true,
      catalog: false,
      profile: false,
      requests: false,
      shop: true,
      home: false,
    });
  });
});
