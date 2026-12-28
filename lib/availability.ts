import { prisma } from "@/lib/prisma";
import { dateOnly, isPastDate, isSlotStarted, toISODate, todayISO, weekdayOfISO } from "@/lib/datetime";
import { getSettings, type ShopSettings } from "@/lib/settings";
import { generateDaySlots, isClosedWeekday, OCCUPYING_STATUSES } from "@/lib/slots";
import { clientSlotState, type SlotState } from "@/lib/slot-state";

export type DaySlot = {
  startMin: number;
  available: boolean;
  reason: "livre" | "ocupado" | "passado" | "bloqueado";
  state: SlotState;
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
  viewerId?: string,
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
        state: dayOff ? "folga" : "passado",
      })),
    };
  }
  const [appointments, blocked] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        date: day,
        status: { in: [...OCCUPYING_STATUSES] },
      },
      select: { startMin: true, endMin: true, status: true, userId: true },
    }),
    prisma.blockedSlot.findMany({
      where: { date: day },
      select: { startMin: true },
    }),
  ]);

  const blockedSet = new Set(blocked.map((item) => item.startMin));

  const detailed: DaySlot[] = slots.map((startMin) => {
    const state = clientSlotState({
      startMin,
      started: isSlotStarted(isoDate, startMin, now),
      blocked: blockedSet.has(startMin),
      appointments,
      viewerId,
    });
    if (state === "livre") return { startMin, available: true, reason: "livre", state };
    if (state === "bloqueado") return { startMin, available: false, reason: "bloqueado", state };
    if (state === "passado") return { startMin, available: false, reason: "passado", state };
    return { startMin, available: false, reason: "ocupado", state };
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
