import { describe, expect, it } from "vitest";
import { summarize, toCSV, percentChange } from "../lib/finance-rules";
import { loyaltyProgress } from "../lib/loyalty-rules";
import { planCoversService, remainingUses } from "../lib/plan-rules";

const now = new Date("2026-12-27T12:00:00.000Z");
const day = (iso: string) => new Date(`${iso}T12:00:00.000Z`);

describe("loyalty card", () => {
  const config = { goal: 3, reward: "1 corte grátis", serviceIds: ["corte"], expiryDays: 30, countPlan: false };

  it("counts only the chosen services, within the validity, after the last reward", () => {
    const progress = loyaltyProgress(config, [
      { serviceId: "corte", startsAt: day("2026-12-20"), fromPlan: false },
      { serviceId: "barba", startsAt: day("2026-12-21"), fromPlan: false },
      { serviceId: "corte", startsAt: day("2026-10-01"), fromPlan: false },
      { serviceId: "corte", startsAt: day("2026-12-22"), fromPlan: true },
      { serviceId: "corte", startsAt: day("2026-12-05"), fromPlan: false },
    ], day("2026-12-10"), now);
    expect(progress).toMatchObject({ stamps: 1, goal: 3, rewardReady: false });
  });

  it("marks the reward ready when the goal is reached", () => {
    const visits = ["2026-12-01", "2026-12-08", "2026-12-15"].map((iso) => ({ serviceId: "corte", startsAt: day(iso), fromPlan: false }));
    expect(loyaltyProgress(config, visits, null, now)).toMatchObject({ stamps: 3, rewardReady: true });
  });

  it("restarts the card after the visits that earned the reward, keeping later visits", () => {
    const visits = ["2026-12-01", "2026-12-08", "2026-12-15", "2026-12-22"].map((iso) => ({ serviceId: "corte", startsAt: day(iso), fromPlan: false }));
    const earned = loyaltyProgress(config, visits, null, now).earnedThrough;
    expect(earned).toEqual(day("2026-12-15"));
    expect(loyaltyProgress(config, visits, earned, now)).toMatchObject({ stamps: 1, rewardReady: false });
  });
});

describe("monthly plan", () => {
  const subscription = { status: "ACTIVE", endsAt: day("2027-01-20"), usesLimit: 4, serviceIds: "corte" };

  it("covers included services while there are uses left", () => {
    expect(planCoversService(subscription, "corte", 3, now)).toBe(true);
    expect(planCoversService(subscription, "corte", 4, now)).toBe(false);
    expect(planCoversService(subscription, "barba", 0, now)).toBe(false);
    expect(remainingUses(subscription, 1)).toBe(3);
  });

  it("stops covering after the plan ends and allows unlimited uses when the limit is zero", () => {
    expect(planCoversService({ ...subscription, endsAt: day("2026-12-01") }, "corte", 0, now)).toBe(false);
    expect(planCoversService({ ...subscription, usesLimit: 0, serviceIds: "" }, "barba", 50, now)).toBe(true);
  });
});

describe("finances", () => {
  const entries = [
    { dateISO: "2026-12-02", kind: "SERVICO" as const, description: "Cabelo", amountCents: 3500 },
    { dateISO: "2026-12-02", kind: "LOJA" as const, description: "Pomada", amountCents: 5999 },
    { dateISO: "2026-12-03", kind: "PLANO" as const, description: "Plano mensal", amountCents: 12000 },
    { dateISO: "2026-12-05", kind: "DESPESA" as const, description: "Aluguel; sala", amountCents: 8000 },
  ];

  it("adds revenue and subtracts expenses", () => {
    expect(summarize(entries)).toEqual({
      servicesCents: 3500,
      shopCents: 5999,
      plansCents: 12000,
      revenueCents: 21499,
      expensesCents: 8000,
      profitCents: 13499,
    });
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(150, 0)).toBeNull();
  });

  it("exports a spreadsheet with expenses as negative values", () => {
    const csv = toCSV(entries).split("\n");
    expect(csv[0]).toBe("Data;Tipo;Descrição;Valor (R$)");
    expect(csv[4]).toBe('05/12/2026;Despesa;"Aluguel; sala";-80,00');
  });
});
