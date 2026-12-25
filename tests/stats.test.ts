import { describe, expect, it } from "vitest";
import { calculateProfileStats } from "../lib/stats";

describe("profile stats", () => {
  it("counts only DONE appointments in the current month and year", () => {
    const stats = calculateProfileStats(
      [
        { status: "DONE", dateISO: "2026-12-02", priceCents: 3500 },
        { status: "DONE", dateISO: "2026-12-20", priceCents: 5000 },
        { status: "DONE", dateISO: "2026-03-10", priceCents: 4500 },
        { status: "SCHEDULED", dateISO: "2026-12-22", priceCents: 3500 },
        { status: "CANCELED", dateISO: "2026-12-04", priceCents: 4500 },
        { status: "DONE", dateISO: "2025-12-04", priceCents: 3500 },
      ],
      "2026-12-25",
    );

    expect(stats.cutsMonth).toBe(2);
    expect(stats.spendMonthCents).toBe(8500);
    expect(stats.cutsYear).toBe(3);
    expect(stats.spendYearCents).toBe(13000);
  });
});
