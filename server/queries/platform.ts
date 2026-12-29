import { addDaysISO, dateOnly, formatShortDate, monthBounds, todayISO, zonedStart } from "@/lib/datetime";
import { percentChange } from "@/lib/finance-rules";
import { formatPhone, whatsappHref } from "@/lib/phone";
import { activityLevel, daysBetween, latestDate, shopFee, type Activity } from "@/lib/platform-metrics";
import { getPlatformSettings } from "@/lib/platform-settings";
import { platformDb } from "@/lib/prisma";
import { addDays, shopAccess, type ShopAccess } from "@/lib/tenant";
import { resolveFeatures } from "@/lib/features";
import { shiftMonth } from "@/server/queries/finance";

export type PlatformShop = {
  id: string;
  slug: string;
  name: string;
  logoUrl: string;
  brandColor: string;
  accentColor: string;
  ownerName: string;
  ownerPhone: string;
  whatsapp: string | null;
  billingWhatsapp: string | null;
  access: ShopAccess;
  until: string | null;
  daysLeft: number | null;
  lastPaid: string | null;
  createdAt: string;
  feeCents: number;
  customFee: boolean;
  notes: string;
  clients: number;
  newClients: number;
  revenueCents: number;
  expensesCents: number;
  profitCents: number;
  profitChange: number | null;
  servicesCents: number;
  storeCents: number;
  plansCents: number;
  expectedCents: number;
  doneCount: number;
  bookingsMonth: number;
  bookingsLast7: number;
  upcoming: number;
  pending: number;
  noShows: number;
  activity: Activity;
  lastActivity: string | null;
  lastActivityDays: number | null;
  features: string[];
  city: string;
};

const label = (value: Date | null) => (value ? formatShortDate(todayISO(value)) : null);

async function finances(year: number, monthIndex: number) {
  const { start, end } = monthBounds(year, monthIndex);
  const range = { gte: dateOnly(start), lte: dateOnly(end) };
  const paid = { gte: zonedStart(start, 0), lt: zonedStart(end, 24 * 60) };
  const [done, orders, plans, expenses] = await Promise.all([
    platformDb.appointment.groupBy({ by: ["shopId"], where: { status: "DONE", date: range }, _sum: { priceCents: true }, _count: { _all: true } }),
    platformDb.shopOrder.groupBy({ by: ["shopId"], where: { status: "PAID", paidAt: paid }, _sum: { priceCents: true } }),
    platformDb.subscription.groupBy({ by: ["shopId"], where: { paidAt: paid }, _sum: { priceCents: true } }),
    platformDb.expense.groupBy({ by: ["shopId"], where: { date: range }, _sum: { amountCents: true } }),
  ]);
  const result = new Map<string, { services: number; store: number; plans: number; expenses: number; done: number }>();
  const get = (id: string) => {
    let row = result.get(id);
    if (!row) {
      row = { services: 0, store: 0, plans: 0, expenses: 0, done: 0 };
      result.set(id, row);
    }
    return row;
  };
  for (const row of done) Object.assign(get(row.shopId), { services: row._sum.priceCents ?? 0, done: row._count._all });
  for (const row of orders) get(row.shopId).store = row._sum.priceCents ?? 0;
  for (const row of plans) get(row.shopId).plans = row._sum.priceCents ?? 0;
  for (const row of expenses) get(row.shopId).expenses = row._sum.amountCents ?? 0;
  return { range, from: paid.gte, until: paid.lt, result };
}

const byShop = <T extends { shopId: string }>(rows: T[]) => new Map(rows.map((row) => [row.shopId, row]));

export async function getPlatformDashboard(year: number, monthIndex: number, now: Date = new Date()) {
  const previous = shiftMonth(year, monthIndex, -1);
  const today = todayISO(now);
  const weekAgo = addDays(now, -7);

  const [settings, shops, current, before, shopSettings, clients, created, scheduled, statusCounts, week, upcoming, pending, lastAppt, lastUser, lastOrder, payments] =
    await Promise.all([
      getPlatformSettings(),
      platformDb.shop.findMany({ orderBy: { createdAt: "desc" } }),
      finances(year, monthIndex),
      finances(previous.year, previous.monthIndex),
      platformDb.setting.findMany(),
      platformDb.user.groupBy({ by: ["shopId"], where: { role: "CLIENT" }, _count: { _all: true } }),
      platformDb.appointment.groupBy({
        by: ["shopId"],
        where: { status: { not: "CANCELED" }, date: { gte: dateOnly(monthBounds(year, monthIndex).start), lte: dateOnly(monthBounds(year, monthIndex).end) } },
        _count: { _all: true },
      }),
      platformDb.appointment.groupBy({
        by: ["shopId"],
        where: { status: "SCHEDULED", date: { gte: dateOnly(monthBounds(year, monthIndex).start), lte: dateOnly(monthBounds(year, monthIndex).end) } },
        _sum: { priceCents: true },
      }),
      platformDb.appointment.groupBy({
        by: ["shopId"],
        where: { status: "NO_SHOW", date: { gte: dateOnly(monthBounds(year, monthIndex).start), lte: dateOnly(monthBounds(year, monthIndex).end) } },
        _count: { _all: true },
      }),
      platformDb.appointment.groupBy({ by: ["shopId"], where: { createdAt: { gte: weekAgo } }, _count: { _all: true } }),
      platformDb.appointment.groupBy({
        by: ["shopId"],
        where: { status: { in: ["PENDING", "SCHEDULED"] }, date: { gte: dateOnly(today), lte: dateOnly(addDaysISO(today, 30)) } },
        _count: { _all: true },
      }),
      platformDb.appointment.groupBy({ by: ["shopId"], where: { status: "PENDING" }, _count: { _all: true } }),
      platformDb.appointment.groupBy({ by: ["shopId"], _max: { updatedAt: true } }),
      platformDb.user.groupBy({ by: ["shopId"], where: { role: "CLIENT" }, _max: { createdAt: true } }),
      platformDb.shopOrder.groupBy({ by: ["shopId"], _max: { updatedAt: true } }),
      platformDb.platformPayment.findMany({ orderBy: { paidAt: "desc" }, take: 200 }),
    ]);

  const newClients = byShop(await platformDb.user.groupBy({
    by: ["shopId"],
    where: { role: "CLIENT", createdAt: { gte: current.from, lt: current.until } },
    _count: { _all: true },
  }));
  const owners = new Map<string, { name: string; phone: string }>();
  for (const owner of await platformDb.user.findMany({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { shopId: true, name: true, phone: true } })) {
    if (!owners.has(owner.shopId)) owners.set(owner.shopId, owner);
  }
  const received = await platformDb.platformPayment.aggregate({ where: { paidAt: { gte: current.from, lt: current.until } }, _sum: { amountCents: true } });

  const maps = {
    settings: byShop(shopSettings),
    clients: byShop(clients),
    created: byShop(created),
    scheduled: byShop(scheduled),
    noShows: byShop(statusCounts),
    week: byShop(week),
    upcoming: byShop(upcoming),
    pending: byShop(pending),
    lastAppt: byShop(lastAppt),
    lastUser: byShop(lastUser),
    lastOrder: byShop(lastOrder),
  };

  const rows: PlatformShop[] = shops.map((stored) => {
    const owner = owners.get(stored.id);
    const shop = owner ? { ...stored, ownerName: owner.name, ownerPhone: owner.phone } : stored;
    const money = current.result.get(shop.id) ?? { services: 0, store: 0, plans: 0, expenses: 0, done: 0 };
    const old = before.result.get(shop.id);
    const revenueCents = money.services + money.store + money.plans;
    const profitCents = revenueCents - money.expenses;
    const oldProfit = old ? old.services + old.store + old.plans - old.expenses : 0;
    const last = latestDate(maps.lastAppt.get(shop.id)?._max.updatedAt, maps.lastUser.get(shop.id)?._max.createdAt, maps.lastOrder.get(shop.id)?._max.updatedAt);
    const bookingsLast7 = maps.week.get(shop.id)?._count._all ?? 0;
    const config = maps.settings.get(shop.id) ?? null;
    const features = resolveFeatures(config);
    const first = shop.ownerName.split(" ")[0];
    const until = label(shop.accessUntil);
    const feeCents = shopFee(shop.monthlyFeeCents, settings.defaultFeeCents);
    return {
      id: shop.id,
      slug: shop.slug,
      name: shop.name,
      logoUrl: shop.logoUrl,
      brandColor: shop.brandColor,
      accentColor: shop.accentColor,
      ownerName: shop.ownerName,
      ownerPhone: shop.ownerPhone ? formatPhone(shop.ownerPhone) : "",
      whatsapp: shop.ownerPhone ? whatsappHref(shop.ownerPhone, `Olá, ${first}! Sou do suporte do sistema da ${shop.name}. Como está sendo o uso?`) : null,
      billingWhatsapp: shop.ownerPhone
        ? whatsappHref(shop.ownerPhone, `Olá, ${first}! Passando para lembrar da mensalidade do sistema da ${shop.name}${until ? ` (acesso até ${until})` : ""}.`)
        : null,
      access: shopAccess(shop, now),
      until,
      daysLeft: shop.accessUntil ? Math.ceil((shop.accessUntil.getTime() - now.getTime()) / 86_400_000) : null,
      lastPaid: label(shop.lastPaidAt),
      createdAt: label(shop.createdAt) ?? "",
      feeCents,
      customFee: shop.monthlyFeeCents !== null,
      notes: shop.notes,
      clients: maps.clients.get(shop.id)?._count._all ?? 0,
      newClients: newClients.get(shop.id)?._count._all ?? 0,
      revenueCents,
      expensesCents: money.expenses,
      profitCents,
      profitChange: old ? percentChange(profitCents, oldProfit) : null,
      servicesCents: money.services,
      storeCents: money.store,
      plansCents: money.plans,
      expectedCents: maps.scheduled.get(shop.id)?._sum.priceCents ?? 0,
      doneCount: money.done,
      bookingsMonth: maps.created.get(shop.id)?._count._all ?? 0,
      bookingsLast7,
      upcoming: maps.upcoming.get(shop.id)?._count._all ?? 0,
      pending: maps.pending.get(shop.id)?._count._all ?? 0,
      noShows: maps.noShows.get(shop.id)?._count._all ?? 0,
      activity: activityLevel({ createdAt: shop.createdAt, lastActivityAt: last, bookingsLast7 }, now),
      lastActivity: label(last),
      lastActivityDays: last ? daysBetween(last, now) : null,
      features: [
        features.mode === "SIMPLE" ? "Simplificado" : features.mode === "CUSTOM" ? "Personalizado" : "Completo",
        ...(features.shop ? ["Loja"] : []),
        ...(features.plans ? ["Planos"] : []),
        ...(features.loyalty ? ["Fidelidade"] : []),
      ],
      city: config?.addressCity ?? "",
    };
  });

  const recurringCents = rows.filter((row) => row.access === "active" && row.until).reduce((total, row) => total + row.feeCents, 0);

  return {
    settings,
    shops: rows,
    recurringCents,
    receivedCents: received._sum.amountCents ?? 0,
    payments: payments.slice(0, 30).map((payment) => ({
      id: payment.id,
      shopName: payment.shopName,
      amountCents: payment.amountCents,
      days: payment.days,
      paidAt: label(payment.paidAt) ?? "",
    })),
  };
}
