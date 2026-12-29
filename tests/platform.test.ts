import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { BRAND_PALETTE, BRAND_THEMES, isReadablePrimary, isVisibleAccent } from "../lib/brand-colors";
import { todayISO } from "../lib/datetime";
import { summarize } from "../lib/finance-rules";
import { activityLevel, platformCSV } from "../lib/platform-metrics";
import { prisma } from "../lib/prisma";
import { getFinanceMonth } from "../server/queries/finance";
import { getPlatformDashboard } from "../server/queries/platform";

describe("brand colors", () => {
  it("only offers readable colors", () => {
    for (const color of BRAND_PALETTE) expect(isReadablePrimary(color.value), color.label).toBe(true);
    for (const theme of BRAND_THEMES) expect(isReadablePrimary(theme.primary) && isVisibleAccent(theme.accent), theme.label).toBe(true);
    expect(isReadablePrimary("#ffffff")).toBe(false);
  });
});

describe("platform dashboard", () => {
  afterAll(() => prisma.$disconnect());

  it("classifies shop activity", () => {
    const now = new Date("2026-12-28T12:00:00Z");
    const old = new Date("2026-10-01T12:00:00Z");
    expect(activityLevel({ createdAt: old, lastActivityAt: null, bookingsLast7: 0 }, now)).toBe("idle");
    expect(activityLevel({ createdAt: old, lastActivityAt: new Date("2026-12-15T12:00:00Z"), bookingsLast7: 0 }, now)).toBe("slow");
    expect(activityLevel({ createdAt: old, lastActivityAt: now, bookingsLast7: 2 }, now)).toBe("active");
  });

  it("neutralizes spreadsheet formulas", () => {
    expect(platformCSV([["=1+1", "-10,00"]])).toBe("'=1+1;-10,00");
  });

  it("matches the barbershop's own finance numbers", async () => {
    const today = todayISO();
    const year = Number(today.slice(0, 4));
    const month = Number(today.slice(5, 7)) - 1;
    const expense = await prisma.expense.create({ data: { description: "Teste", amountCents: 500, date: new Date(`${today}T00:00:00Z`) } });
    const own = summarize((await getFinanceMonth(year, month)).entries);
    const demo = (await getPlatformDashboard(year, month)).shops.find((shop) => shop.id === "default");
    await prisma.expense.delete({ where: { id: expense.id } });
    expect(demo?.revenueCents).toBe(own.revenueCents);
    expect(demo?.expensesCents).toBe(own.expensesCents);
    expect(demo?.profitCents).toBe(own.profitCents);
  });
});

describe("platform app manifest", () => {
  it("opens the platform dashboard with the BARBERK GESTÃO icons", () => {
    const manifest = JSON.parse(readFileSync("public/brand/barberk/manifest.json", "utf8"));
    expect(manifest.name).toBe("BARBERK GESTÃO");
    expect(manifest.start_url).toBe("/plataforma");
    for (const icon of manifest.icons) expect(existsSync(`public${icon.src}`)).toBe(true);
  });
});
