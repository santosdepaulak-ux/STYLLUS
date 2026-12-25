import { prisma } from "@/lib/prisma";
import { dateOnly, isPastDate, isSlotStarted, toISODate, todayISO, weekdayOfISO } from "@/lib/datetime";
import { getSettings, type ShopSettings } from "@/lib/settings";
import { generateDaySlots, isClosedWeekday, OCCUPYING_STATUSES } from "@/lib/slots";

export type DaySlot = {
  startMin: number;
  available: boolean;
  reason: "livre" | "ocupado" | "passado" | "bloqueado";
};

export type DayAvailability = {
  date: string;
  closed: boolean;
  closedLabel: "Fechado" | "Folga" | null;
  past: boolean;
  total: number;
  available: number;
  slots: DaySlot[];
};

export async function getDayAvailability(
  isoDate: string,
  now: Date = new Date(),
  settings?: ShopSettings,
): Promise<DayAvailability> {
  const shop = settings ?? (await getSettings());
  const slots = generateDaySlots(shop.openMin, shop.closeMin, shop.slotMin);
  const weekdayClosed = isClosedWeekday(weekdayOfISO(isoDate), shop.closedWeekdays);
  const past = isPastDate(isoDate, now);
  const day = dateOnly(isoDate);
  const dayOff = await prisma.dayOff.findUnique({ where: { date: day } });
  const closed = weekdayClosed || Boolean(dayOff);
  const closedLabel = dayOff ? "Folga" : weekdayClosed ? "Fechado" : null;

  if (closed || past) {
    return {
      date: isoDate,
      closed,
      closedLabel,
      past,
      total: slots.length,
      available: 0,
      slots: slots.map((startMin) => ({
        startMin,
        available: false,
        reason: past ? "passado" : "ocupado",
      })),
    };
  }
  const [appointments, blocked] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        date: day,
        status: { in: [...OCCUPYING_STATUSES] },
      },
      select: { startMin: true },
    }),
    prisma.blockedSlot.findMany({
      where: { date: day },
      select: { startMin: true },
    }),
  ]);

  const occupied = new Set(appointments.map((item) => item.startMin));
  const blockedSet = new Set(blocked.map((item) => item.startMin));

  const detailed = slots.map((startMin) => {
    if (isSlotStarted(isoDate, startMin, now)) {
      return { startMin, available: false, reason: "passado" as const };
    }
    if (blockedSet.has(startMin)) {
      return { startMin, available: false, reason: "bloqueado" as const };
    }
    if (occupied.has(startMin)) {
      return { startMin, available: false, reason: "ocupado" as const };
    }
    return { startMin, available: true, reason: "livre" as const };
  });

  return {
    date: isoDate,
    closed: false,
    closedLabel: null,
    past: false,
    total: slots.length,
    available: detailed.filter((slot) => slot.available).length,
    slots: detailed,
  };
}

export async function getRangeAvailability(dates: string[], now: Date = new Date()): Promise<DayAvailability[]> {
  const settings = await getSettings();
  const result: DayAvailability[] = [];
  for (const date of dates) {
    result.push(await getDayAvailability(date, now, settings));
  }
  return result;
}

export function nextOpenDates(count: number, now: Date = new Date()): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${todayISO(now)}T00:00:00.000Z`);
  while (dates.length < count) {
    dates.push(toISODate(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}
