import { prisma } from "@/lib/prisma";
import { dateOnly, toISODate } from "@/lib/datetime";
import { getSettings } from "@/lib/settings";
import { generateDaySlots } from "@/lib/slots";

export async function getAdminDay(isoDate: string) {
  const settings = await getSettings();
  const slots = generateDaySlots(settings.openMin, settings.closeMin, settings.slotMin);
  const day = dateOnly(isoDate);

  const [appointments, blocked, dayOff] = await Promise.all([
    prisma.appointment.findMany({
      where: { date: day },
      include: { user: true, service: true },
      orderBy: { startMin: "asc" },
    }),
    prisma.blockedSlot.findMany({ where: { date: day } }),
    prisma.dayOff.findUnique({ where: { date: day } }),
  ]);

  const occupying = appointments.filter(
    (item) => item.status === "PENDING" || item.status === "SCHEDULED" || item.status === "DONE",
  );
  const byStart = new Map(occupying.map((item) => [item.startMin, item]));
  const blockedSet = new Set(blocked.map((item) => item.startMin));

  const rows = slots.map((startMin) => {
    const appointment = byStart.get(startMin) ?? null;
    return {
      startMin,
      blocked: blockedSet.has(startMin),
      appointment: appointment
        ? {
            id: appointment.id,
            status: appointment.status,
            note: appointment.note,
            priceCents: appointment.priceCents,
            fromPlan: Boolean(appointment.subscriptionId),
            createdAt: appointment.createdAt.toISOString(),
            dateISO: toISODate(appointment.date),
            startMin: appointment.startMin,
            clientName: appointment.user.name,
            clientPhone: appointment.user.phone,
            serviceName: appointment.service.name,
          }
        : null,
    };
  });

  const scheduled = appointments.filter((item) => item.status === "SCHEDULED");
  const done = appointments.filter((item) => item.status === "DONE");

  return {
    dateISO: isoDate,
    dayOff: Boolean(dayOff),
    rows,
    kpis: {
      scheduled: scheduled.length,
      done: done.length,
      expectedCents: [...scheduled, ...done].reduce((sum, item) => sum + item.priceCents, 0),
      realizedCents: done.reduce((sum, item) => sum + item.priceCents, 0),
    },
  };
}
