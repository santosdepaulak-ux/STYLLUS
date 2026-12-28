import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { dateOnly, isSlotStarted, toISODate, zonedStart } from "@/lib/datetime";
import { getSettings } from "@/lib/settings";
import { generateDaySlots, isClosedWeekday, OCCUPYING_STATUSES, slotKey } from "@/lib/slots";
import { weekdayOfISO } from "@/lib/datetime";
import { notifyAdminsOfRequest, notifyClientOfDecision } from "@/lib/notifications";
import { splitIds } from "@/lib/plan-rules";

export const SLOT_TAKEN_MESSAGE = "Esse horário acabou de ser reservado, escolha outro";

export type BookInput = {
  userId: string;
  serviceId: string;
  dateISO: string;
  startMin: number;
  note?: string;
};

function isUniqueConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function assertSlotBookable(dateISO: string, startMin: number, now: Date = new Date()) {
  const settings = await getSettings();
  const slots = generateDaySlots(settings.openMin, settings.closeMin, settings.slotMin);
  if (!slots.includes(startMin)) {
    return { ok: false as const, error: "Horário inválido." };
  }
  if (isClosedWeekday(weekdayOfISO(dateISO), settings.closedWeekdays)) {
    return { ok: false as const, error: "A barbearia está fechada neste dia." };
  }
  const dayOff = await prisma.dayOff.findUnique({ where: { date: dateOnly(dateISO) } });
  if (dayOff) {
    return { ok: false as const, error: "Este dia está marcado como folga." };
  }
  if (isSlotStarted(dateISO, startMin, now)) {
    return { ok: false as const, error: "Este horário já passou." };
  }

  const day = dateOnly(dateISO);
  const blocked = await prisma.blockedSlot.findUnique({
    where: { date_startMin: { date: day, startMin } },
  });
  if (blocked) {
    return { ok: false as const, error: "Este horário está bloqueado." };
  }

  return { ok: true as const, settings };
}

export async function createBooking(
  input: BookInput,
  now: Date = new Date(),
  options?: { confirmed?: boolean; subscriptionId?: string | null },
) {
  const check = await assertSlotBookable(input.dateISO, input.startMin, now);
  if (!check.ok) return check;

  const service = await prisma.service.findFirst({
    where: { id: input.serviceId, active: true },
  });
  if (!service) {
    return { ok: false as const, error: "Serviço indisponível." };
  }
  if (input.startMin + service.durationMin > check.settings.closeMin) {
    return { ok: false as const, error: "Esse serviço não cabe antes do fechamento." };
  }

  const day = dateOnly(input.dateISO);
  const key = slotKey(input.dateISO, input.startMin);
  const endMin = input.startMin + service.durationMin;

  try {
    const appointment = await prisma.$transaction(async (tx) => {
      const conflict = await durationConflict(tx, day, input.startMin, endMin);
      if (conflict) throw new Error(conflict);

      return tx.appointment.create({
        data: {
          userId: input.userId,
          serviceId: service.id,
          date: day,
          startMin: input.startMin,
          endMin: input.startMin + service.durationMin,
          priceCents: options?.subscriptionId ? 0 : service.priceCents,
          subscriptionId: options?.subscriptionId ?? null,
          status: options?.confirmed ? "SCHEDULED" : "PENDING",
          note: input.note?.trim() ? input.note.trim() : null,
          slotKey: key,
        },
        include: { service: true, user: true },
      });
    });

    if (appointment.status === "PENDING") {
      await notifyAdminsOfRequest(appointment);
    }

    return { ok: true as const, appointment };
  } catch (error) {
    if (error instanceof Error && error.message === "SLOT_TAKEN") {
      return { ok: false as const, error: SLOT_TAKEN_MESSAGE };
    }
    if (error instanceof Error && error.message === "SLOT_BLOCKED") {
      return { ok: false as const, error: "Este horário está bloqueado." };
    }
    if (isUniqueConflict(error)) {
      return { ok: false as const, error: SLOT_TAKEN_MESSAGE };
    }
    throw error;
  }
}

export async function acceptBooking(appointmentId: string) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: { user: true },
  });
  if (!appointment) return { ok: false as const, error: "Pedido não encontrado." };
  if (appointment.status !== "PENDING") {
    return { ok: false as const, error: "Este pedido já foi respondido." };
  }

  await prisma.appointment.update({
    where: { id: appointment.id },
    data: { status: "SCHEDULED" },
  });
  await notifyClientOfDecision(appointment, "accepted", true);
  return { ok: true as const };
}

export async function cancelBooking(options: {
  appointmentId: string;
  actorId: string;
  actorRole: "CLIENT" | "ADMIN";
  reason?: string;
  now?: Date;
}) {
  const now = options.now ?? new Date();
  const appointment = await prisma.appointment.findUnique({
    where: { id: options.appointmentId },
    include: { user: true },
  });
  if (!appointment) {
    return { ok: false as const, error: "Agendamento não encontrado." };
  }
  if (options.actorRole !== "ADMIN" && appointment.userId !== options.actorId) {
    return { ok: false as const, error: "Você só pode cancelar os seus agendamentos." };
  }
  if (appointment.status !== "SCHEDULED" && appointment.status !== "PENDING") {
    return { ok: false as const, error: "Este agendamento não pode ser cancelado." };
  }

  const reason = options.reason?.trim() ?? "";
  if (options.actorRole === "ADMIN" && reason.length < 3) {
    return { ok: false as const, error: "Escreva o motivo do cancelamento." };
  }
  if (reason.length > 240) {
    return { ok: false as const, error: "O motivo pode ter no máximo 240 caracteres." };
  }

  if (options.actorRole !== "ADMIN" && appointment.status === "SCHEDULED") {
    const settings = await getSettings();
    const start = zonedStart(toISODate(appointment.date), appointment.startMin);
    const cutoffMs = settings.cancelCutoffMin * 60 * 1000;
    if (start.getTime() - now.getTime() < cutoffMs) {
      return {
        ok: false as const,
        error: `O cancelamento só é permitido até ${Math.round(settings.cancelCutoffMin / 60)} horas antes.`,
      };
    }
  }

  await prisma.appointment.update({
    where: { id: appointment.id },
    data: {
      status: "CANCELED",
      slotKey: null,
      cancelReason: options.actorRole === "ADMIN" ? reason : null,
      cancelNoticeSeenAt: null,
    },
  });

  if (options.actorRole === "ADMIN") {
    await notifyClientOfDecision(appointment, "canceled", appointment.status === "PENDING", reason);
  }

  return { ok: true as const };
}

export async function rescheduleBooking(options: {
  appointmentId: string;
  actorId: string;
  actorRole: "CLIENT" | "ADMIN";
  dateISO: string;
  startMin: number;
  serviceId?: string;
  now?: Date;
}) {
  const now = options.now ?? new Date();
  const appointment = await prisma.appointment.findUnique({
    where: { id: options.appointmentId },
    include: { service: true, subscription: true },
  });
  if (!appointment) {
    return { ok: false as const, error: "Agendamento não encontrado." };
  }
  if (options.actorRole !== "ADMIN" && appointment.userId !== options.actorId) {
    return { ok: false as const, error: "Você só pode reagendar os seus horários." };
  }
  if (appointment.status !== "SCHEDULED") {
    return { ok: false as const, error: "Só é possível reagendar um horário marcado." };
  }

  if (options.actorRole !== "ADMIN") {
    const settings = await getSettings();
    const start = zonedStart(toISODate(appointment.date), appointment.startMin);
    if (start.getTime() - now.getTime() < settings.cancelCutoffMin * 60 * 1000) {
      return {
        ok: false as const,
        error: `O reagendamento só é permitido até ${Math.round(settings.cancelCutoffMin / 60)} horas antes.`,
      };
    }
  }

  const check = await assertSlotBookable(options.dateISO, options.startMin, now);
  if (!check.ok) return check;

  let service = appointment.service;
  if (options.serviceId && options.serviceId !== appointment.serviceId) {
    const nextService = await prisma.service.findFirst({
      where: { id: options.serviceId, active: true },
    });
    if (!nextService) return { ok: false as const, error: "Serviço indisponível." };
    service = nextService;
  }
  if (options.startMin + service.durationMin > check.settings.closeMin) {
    return { ok: false as const, error: "Esse serviço não cabe antes do fechamento." };
  }

  const day = dateOnly(options.dateISO);
  const key = slotKey(options.dateISO, options.startMin);
  const endMin = options.startMin + service.durationMin;
  const keepsPlan = Boolean(
    appointment.subscription &&
      (splitIds(appointment.subscription.serviceIds).length === 0 ||
        splitIds(appointment.subscription.serviceIds).includes(service.id)),
  );

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const conflict = await durationConflict(tx, day, options.startMin, endMin, appointment.id);
      if (conflict) throw new Error(conflict);

      return tx.appointment.update({
        where: { id: appointment.id },
        data: {
          date: day,
          startMin: options.startMin,
          endMin: options.startMin + service.durationMin,
          serviceId: service.id,
          priceCents: keepsPlan ? 0 : service.priceCents,
          subscriptionId: keepsPlan ? appointment.subscriptionId : null,
          slotKey: key,
        },
        include: { service: true, user: true },
      });
    });
    return { ok: true as const, appointment: updated };
  } catch (error) {
    if (error instanceof Error && error.message === "SLOT_TAKEN") {
      return { ok: false as const, error: SLOT_TAKEN_MESSAGE };
    }
    if (error instanceof Error && error.message === "SLOT_BLOCKED") {
      return { ok: false as const, error: "Este horário está bloqueado." };
    }
    if (isUniqueConflict(error)) {
      return { ok: false as const, error: SLOT_TAKEN_MESSAGE };
    }
    throw error;
  }
}

async function durationConflict(
  tx: Prisma.TransactionClient,
  day: Date,
  startMin: number,
  endMin: number,
  ignoreId?: string,
) {
  const appointments = await tx.appointment.findMany({
    where: {
      date: day,
      status: { in: [...OCCUPYING_STATUSES] },
      ...(ignoreId ? { id: { not: ignoreId } } : {}),
    },
    select: { startMin: true, endMin: true },
  });
  if (appointments.some((item) => startMin < item.endMin && item.startMin < endMin)) {
    return "SLOT_TAKEN";
  }
  const blocked = await tx.blockedSlot.findMany({
    where: { date: day },
    select: { startMin: true },
  });
  if (blocked.some((item) => item.startMin >= startMin && item.startMin < endMin)) {
    return "SLOT_BLOCKED";
  }
  return null;
}
