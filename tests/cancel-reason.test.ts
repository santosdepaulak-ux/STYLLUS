import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { acceptBooking, cancelBooking, createBooking } from "../lib/booking";
import { addDaysISO, todayISO, weekdayOfISO } from "../lib/datetime";

function nextOpenDate(): string {
  let date = addDaysISO(todayISO(), 2);
  while (weekdayOfISO(date) === 0) {
    date = addDaysISO(date, 1);
  }
  return date;
}

describe("admin cancel reason", () => {
  const phone = "5544999910099";
  let serviceId = "";
  let clientId = "";
  let adminId = "";

  beforeAll(async () => {
    const service = await prisma.service.findFirst({ where: { slug: "cabelo" } });
    const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    if (!service || !admin) throw new Error("Seed the database before running tests.");
    serviceId = service.id;
    adminId = admin.id;
    const user = await prisma.user.upsert({
      where: { shopId_phone: { shopId: "default", phone } },
      update: {},
      create: {
        name: "Cliente Motivo",
        phone,
        pinHash: await bcrypt.hash("1234", 10),
        role: "CLIENT",
      },
    });
    clientId = user.id;
  });

  afterAll(async () => {
    await prisma.appointment.deleteMany({ where: { userId: clientId } });
    await prisma.notification.deleteMany({ where: { userId: clientId } });
    await prisma.$disconnect();
  });

  it("requires a reason when the admin cancels and stores it for the client", async () => {
    let dateISO = nextOpenDate();
    while (weekdayOfISO(dateISO) === 0 || (await prisma.dayOff.findFirst({ where: { date: new Date(`${dateISO}T00:00:00.000Z`) } }))) {
      dateISO = addDaysISO(dateISO, 1);
    }
    const startMin = 540;
    await prisma.appointment.deleteMany({
      where: { date: new Date(`${dateISO}T00:00:00.000Z`), startMin },
    });

    const created = await createBooking({
      userId: clientId,
      serviceId,
      dateISO,
      startMin,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const accepted = await acceptBooking(created.appointment.id);
    expect(accepted.ok).toBe(true);

    const missing = await cancelBooking({
      appointmentId: created.appointment.id,
      actorId: adminId,
      actorRole: "ADMIN",
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.error).toBe("Escreva o motivo do cancelamento.");

    const canceled = await cancelBooking({
      appointmentId: created.appointment.id,
      actorId: adminId,
      actorRole: "ADMIN",
      reason: "  Barbeiro indisponível  ",
    });
    expect(canceled.ok).toBe(true);

    const stored = await prisma.appointment.findUnique({ where: { id: created.appointment.id } });
    expect(stored?.status).toBe("CANCELED");
    expect(stored?.cancelReason).toBe("Barbeiro indisponível");
    expect(stored?.cancelNoticeSeenAt).toBeNull();

    const notice = await prisma.notification.findFirst({
      where: { userId: clientId },
      orderBy: { createdAt: "desc" },
    });
    expect(notice?.body).toContain("Barbeiro indisponível");
  });
});
