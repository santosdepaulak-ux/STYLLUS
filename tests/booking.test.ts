import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { createBooking } from "../lib/booking";
import { addDaysISO, dateOnly, todayISO, weekdayOfISO } from "../lib/datetime";
import { getSettings } from "../lib/settings";
import { isClosedWeekday } from "../lib/slots";

async function nextOpenDate(closedWeekdays: string): Promise<string> {
  let date = addDaysISO(todayISO(), 1);
  while (
    isClosedWeekday(weekdayOfISO(date), closedWeekdays) ||
    (await prisma.dayOff.findFirst({ where: { date: dateOnly(date) } }))
  ) {
    date = addDaysISO(date, 1);
  }
  return date;
}

describe("duplicate booking", () => {
  const phones = ["5544999910001", "5544999910002"];
  let serviceId = "";
  let userIds: string[] = [];

  beforeAll(async () => {
    const service = await prisma.service.findFirst({ where: { slug: "cabelo" } });
    if (!service) throw new Error("Seed the database before running tests.");
    serviceId = service.id;
    const pinHash = await bcrypt.hash("1234", 10);
    userIds = [];
    for (const [index, phone] of phones.entries()) {
      const user = await prisma.user.upsert({
        where: { shopId_phone: { shopId: "default", phone } },
        update: {},
        create: { name: `Cliente Teste ${index + 1}`, phone, pinHash, role: "CLIENT" },
      });
      userIds.push(user.id);
    }
  });

  afterAll(async () => {
    await prisma.appointment.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.$disconnect();
  });

  it("rejects a second booking on the same date and start time", async () => {
    const settings = await getSettings();
    const dateISO = await nextOpenDate(settings.closedWeekdays);
    const startMin = settings.openMin;
    await prisma.appointment.deleteMany({
      where: { date: new Date(`${dateISO}T00:00:00.000Z`), startMin },
    });

    const first = await createBooking({
      userId: userIds[0],
      serviceId,
      dateISO,
      startMin,
    });
    expect(first.ok).toBe(true);
    if (first.ok) expect(first.appointment.status).toBe("PENDING");

    const second = await createBooking({
      userId: userIds[1],
      serviceId,
      dateISO,
      startMin,
    });
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error).toBe("Esse horário acabou de ser reservado, escolha outro");
    }
  });
});
