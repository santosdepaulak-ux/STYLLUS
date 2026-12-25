import { describe, expect, it } from "vitest";
import { filterHaircuts } from "../lib/search";

const cuts = [
  { name: "Crespo com Degradê", hairType: "CRESPO", size: "MEDIO", tags: "crespo,degrade", description: "Degradê limpo", active: true },
  { name: "High Top Fade", hairType: "CRESPO", size: "GRANDE", tags: "fade,degrade", description: "Topo alto", active: true },
  { name: "Social Clássico", hairType: "LISO", size: "PEQUENO", tags: "social", description: "Clássico", active: true },
  { name: "Cacheado com Fade", hairType: "CACHEADO", size: "MEDIO", tags: "fade", description: "Fade", active: false },
];

describe("haircut filters", () => {
  it("filters by hair type and size", () => {
    const result = filterHaircuts(cuts, { hairType: "CRESPO", size: "MEDIO", activeOnly: true });
    expect(result.map((item) => item.name)).toEqual(["Crespo com Degradê"]);
  });

  it("finds degradê ignoring accents and case", () => {
    const result = filterHaircuts(cuts, { query: "DEGRADE", activeOnly: true });
    expect(result.map((item) => item.name)).toEqual(["Crespo com Degradê", "High Top Fade"]);
  });
});
