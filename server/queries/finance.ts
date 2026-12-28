import { dateOnly, monthBounds, todayISO, toISODate, zonedStart } from "@/lib/datetime";
import type { FinanceEntry } from "@/lib/finance-rules";
import { prisma } from "@/lib/prisma";

export function parseMonth(value: string | undefined, today: string): { year: number; monthIndex: number } {
  const match = value?.match(/^(\d{4})-(\d{2})$/);
  if (match) {
    const monthIndex = Number(match[2]) - 1;
    if (monthIndex >= 0 && monthIndex <= 11) return { year: Number(match[1]), monthIndex };
  }
  return { year: Number(today.slice(0, 4)), monthIndex: Number(today.slice(5, 7)) - 1 };
}

export function shiftMonth(year: number, monthIndex: number, delta: number) {
  const date = new Date(Date.UTC(year, monthIndex + delta, 1));
  return { year: date.getUTCFullYear(), monthIndex: date.getUTCMonth() };
}

export function monthKey(year: number, monthIndex: number) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

export async function getFinanceMonth(year: number, monthIndex: number) {
  const { start, end } = monthBounds(year, monthIndex);
  const from = zonedStart(start, 0);
  const until = zonedStart(end, 24 * 60);

  const [done, scheduled, noShows, orders, subscriptions, expenses] = await Promise.all([
    prisma.appointment.findMany({
      where: { status: "DONE", date: { gte: dateOnly(start), lte: dateOnly(end) } },
      include: { service: true, user: true },
    }),
    prisma.appointment.findMany({
      where: { status: "SCHEDULED", date: { gte: dateOnly(start), lte: dateOnly(end) } },
      select: { priceCents: true },
    }),
    prisma.appointment.count({
      where: { status: "NO_SHOW", date: { gte: dateOnly(start), lte: dateOnly(end) } },
    }),
    prisma.shopOrder.findMany({
      where: { status: "PAID", paidAt: { gte: from, lt: until } },
      include: { user: true },
    }),
    prisma.subscription.findMany({
      where: { paidAt: { gte: from, lt: until } },
      include: { user: true },
    }),
    prisma.expense.findMany({
      where: { date: { gte: dateOnly(start), lte: dateOnly(end) } },
      orderBy: { date: "desc" },
    }),
  ]);

  const entries: FinanceEntry[] = [
    ...done.map((item) => ({
      dateISO: toISODate(item.date),
      kind: "SERVICO" as const,
      description: `${item.service.name} · ${item.user.name}${item.subscriptionId ? " (plano)" : ""}`,
      amountCents: item.priceCents,
    })),
    ...orders.map((item) => ({
      dateISO: todayISO(item.paidAt!),
      kind: "LOJA" as const,
      description: `${item.productName} · ${item.user.name}`,
      amountCents: item.priceCents,
    })),
    ...subscriptions.map((item) => ({
      dateISO: todayISO(item.paidAt!),
      kind: "PLANO" as const,
      description: `${item.planName} · ${item.user.name}`,
      amountCents: item.priceCents,
    })),
    ...expenses.map((item) => ({
      dateISO: toISODate(item.date),
      kind: "DESPESA" as const,
      description: `${item.category} · ${item.description}`,
      amountCents: item.amountCents,
    })),
  ].sort((a, b) => a.dateISO.localeCompare(b.dateISO));

  const paidVisits = done.filter((item) => item.priceCents > 0);
  const byService = new Map<string, { name: string; count: number; cents: number }>();
  for (const item of done) {
    const current = byService.get(item.serviceId) ?? { name: item.service.name, count: 0, cents: 0 };
    current.count += 1;
    current.cents += item.priceCents;
    byService.set(item.serviceId, current);
  }

  const days: string[] = [];
  const cursor = dateOnly(start);
  while (toISODate(cursor) <= end) {
    days.push(toISODate(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return {
    start,
    end,
    days,
    entries,
    doneCount: done.length,
    planVisits: done.length - paidVisits.length,
    averageTicketCents: paidVisits.length
      ? Math.round(paidVisits.reduce((total, item) => total + item.priceCents, 0) / paidVisits.length)
      : 0,
    expectedCents: scheduled.reduce((total, item) => total + item.priceCents, 0),
    noShows,
    topServices: [...byService.values()].sort((a, b) => b.count - a.count || b.cents - a.cents).slice(0, 5),
    expenses: expenses.map((item) => ({
      id: item.id,
      description: item.description,
      category: item.category,
      amountCents: item.amountCents,
      dateISO: toISODate(item.date),
    })),
  };
}
