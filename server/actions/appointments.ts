"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { acceptBooking, cancelBooking, createBooking, rescheduleBooking } from "@/lib/booking";
import { getDayAvailability, getRangeAvailability, nextOpenDates } from "@/lib/availability";
import { canMarkAttendance } from "@/lib/attendance";
import { monthBounds, toISODate } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/session";
import { getFeatures } from "@/lib/features";
import { getLoyaltyForUser } from "@/lib/loyalty";
import { findCoveringSubscription } from "@/lib/plans";
import type { ActionResult } from "@/lib/utils";
import { normalizePhone } from "@/lib/phone";
import bcrypt from "bcryptjs";

const bookSchema = z.object({
  serviceId: z.string().min(1).optional(),
  dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startMin: z.number().int(),
  note: z.string().max(240).optional(),
  rescheduleId: z.string().optional(),
});

export async function fetchDayAvailability(dateISO: string) {
  const user = await requireUser();
  if (!user) return { ok: false as const, error: "Faça login para continuar." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
    return { ok: false as const, error: "Data inválida." };
  }
  const day = await getDayAvailability(dateISO, undefined, undefined, user.id);
  return { ok: true as const, data: day };
}

export async function fetchNextDaysAvailability() {
  const user = await requireUser();
  if (!user) return { ok: false as const, error: "Faça login para continuar." };
  const days = await getRangeAvailability(nextOpenDates(7));
  return { ok: true as const, data: days };
}

export async function fetchMonthAvailability(year: number, monthIndex: number) {
  const user = await requireUser();
  if (!user) return { ok: false as const, error: "Faça login para continuar." };
  const { start, end } = monthBounds(year, monthIndex);
  const dates: string[] = [];
  const cursor = new Date(`${start}T00:00:00.000Z`);
  const last = new Date(`${end}T00:00:00.000Z`);
  while (cursor <= last) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  const days = await getRangeAvailability(dates);
  return { ok: true as const, data: days };
}

export async function bookAppointmentAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Faça login para agendar." };

  const parsed = bookSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const features = await getFeatures();
  let serviceId = parsed.data.serviceId;
  if (!features.services || !serviceId) {
    const fallback = await prisma.service.findFirst({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
    });
    if (!fallback) return { ok: false, error: "Nenhum serviço disponível para marcar o horário." };
    if (!features.services) serviceId = fallback.id;
  }
  if (!serviceId) return { ok: false, error: "Escolha um serviço." };

  if (parsed.data.rescheduleId) {
    const moved = await rescheduleBooking({
      appointmentId: parsed.data.rescheduleId,
      actorId: user.id,
      actorRole: user.role,
      dateISO: parsed.data.dateISO,
      startMin: parsed.data.startMin,
      serviceId,
    });
    if (!moved.ok) return moved;
    revalidatePath("/perfil");
    revalidatePath("/agendar");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
    return { ok: true, data: { id: moved.appointment.id } };
  }

  const covering = await findCoveringSubscription(user.id, serviceId);
  const created = await createBooking({
    userId: user.id,
    serviceId,
    dateISO: parsed.data.dateISO,
    startMin: parsed.data.startMin,
    note: parsed.data.note,
  }, undefined, { confirmed: !features.requests, subscriptionId: covering?.id ?? null });
  if (!created.ok) return created;

  revalidatePath("/perfil");
  revalidatePath("/agendar");
  revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
  revalidatePath("/perfil");
  return { ok: true, data: { id: created.appointment.id } };
}

export async function adminAcceptAppointmentAction(appointmentId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const parsed = z.string().min(1).safeParse(appointmentId);
  if (!parsed.success) return { ok: false, error: "Pedido inválido." };

  const result = await acceptBooking(parsed.data);
  if (!result.ok) return result;
  revalidatePath("/perfil");
  revalidatePath("/agendar");
  revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
  return { ok: true, data: undefined };
}

const cancelReasonSchema = z.string().trim().max(240);

export async function cancelAppointmentAction(appointmentId: string, reason?: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Faça login para continuar." };
  const parsed = z.string().min(1).safeParse(appointmentId);
  if (!parsed.success) return { ok: false, error: "Agendamento inválido." };
  const parsedReason = reason === undefined ? undefined : cancelReasonSchema.safeParse(reason);
  if (parsedReason && !parsedReason.success) return { ok: false, error: "O motivo pode ter no máximo 240 caracteres." };

  const result = await cancelBooking({
    appointmentId: parsed.data,
    actorId: user.id,
    actorRole: user.role,
    reason: parsedReason?.data,
  });
  if (!result.ok) return result;
  revalidatePath("/perfil");
  revalidatePath("/agendar");
  revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
  return { ok: true, data: undefined };
}

const adminBookSchema = z.object({
  dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startMin: z.number().int(),
  serviceId: z.string().min(1),
  note: z.string().max(240).optional(),
  clientId: z.string().optional(),
  clientName: z.string().trim().min(2).max(80).optional(),
  clientPhone: z.string().optional(),
  clientPin: z.string().regex(/^\d{4}$/).optional(),
});

export async function adminCreateAppointmentAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };

  const parsed = adminBookSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  let userId = parsed.data.clientId;
  if (userId && !(await prisma.user.findFirst({ where: { id: userId, role: "CLIENT" }, select: { id: true } }))) {
    return { ok: false, error: "Cliente não encontrado." };
  }
  if (!userId) {
    const phone = parsed.data.clientPhone ? normalizePhone(parsed.data.clientPhone) : null;
    if (!parsed.data.clientName || !phone || !parsed.data.clientPin) {
      return { ok: false, error: "Informe o cliente existente ou nome, telefone e PIN do novo cliente." };
    }
    const existing = await prisma.user.findFirst({ where: { phone } });
    if (existing) {
      userId = existing.id;
    } else {
      const createdUser = await prisma.user.create({
        data: {
          name: parsed.data.clientName,
          phone,
          pinHash: await bcrypt.hash(parsed.data.clientPin, 10),
          role: "CLIENT",
        },
      });
      userId = createdUser.id;
    }
  }

  const covering = await findCoveringSubscription(userId, parsed.data.serviceId);
  const created = await createBooking({
    userId,
    serviceId: parsed.data.serviceId,
    dateISO: parsed.data.dateISO,
    startMin: parsed.data.startMin,
    note: parsed.data.note,
  }, undefined, { confirmed: true, subscriptionId: covering?.id ?? null });
  if (!created.ok) return created;
  revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
  revalidatePath("/agendar");
  revalidatePath("/perfil");
  return { ok: true, data: { id: created.appointment.id } };
}

export async function adminUpdateStatusAction(
  appointmentId: string,
  status: "DONE" | "CANCELED" | "NO_SHOW",
  reason?: string,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };

  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
  if (!appointment) return { ok: false, error: "Agendamento não encontrado." };
  if (appointment.status === "PENDING" && status !== "CANCELED") {
    return { ok: false, error: "Aceite o pedido antes de alterar o status." };
  }
  if (status !== "CANCELED" && !canMarkAttendance(appointment.status, toISODate(appointment.date), appointment.startMin)) {
    return { ok: false, error: "PAGO e FALTA só podem ser marcados depois que o horário começar." };
  }

  if (status === "CANCELED") {
    const parsedReason = reason === undefined ? undefined : cancelReasonSchema.safeParse(reason);
    if (parsedReason && !parsedReason.success) return { ok: false, error: "O motivo pode ter no máximo 240 caracteres." };
    const result = await cancelBooking({
      appointmentId,
      actorId: admin.id,
      actorRole: "ADMIN",
      reason: parsedReason?.data,
    });
    if (!result.ok) return result;
  } else {
    const before = status === "DONE" ? await getLoyaltyForUser(appointment.userId) : null;
    await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status,
        slotKey: status === "NO_SHOW" ? null : appointment.slotKey,
      },
    });
    if (before && !before.rewardReady) {
      const after = await getLoyaltyForUser(appointment.userId);
      if (after && !after.rewardReady && after.stamps > before.stamps) {
        await prisma.notification.create({
          data: {
            userId: appointment.userId,
            title: "Novo ponto no cartão fidelidade",
            body: `Seu atendimento foi confirmado. Cartão: ${after.stamps} de ${after.goal}.`,
            href: "/perfil",
          },
        });
      }
      if (after?.rewardReady) {
        await prisma.notification.create({
          data: {
            userId: appointment.userId,
            title: "Cartão fidelidade completo",
            body: `Você ganhou: ${after.reward}. Mostre esta mensagem na barbearia.`,
            href: "/agendar",
          },
        });
      }
    }
  }

  revalidatePath("/admin/agenda");
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/clientes");
  revalidatePath("/admin/financas");
  revalidatePath("/perfil");
  revalidatePath("/agendar");
  return { ok: true, data: undefined };
}

export async function dismissCancelNoticeAction(appointmentId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Faça login para continuar." };
  const parsed = z.string().min(1).safeParse(appointmentId);
  if (!parsed.success) return { ok: false, error: "Agendamento inválido." };

  await prisma.appointment.updateMany({
    where: {
      id: parsed.data,
      userId: user.id,
      status: "CANCELED",
      cancelReason: { not: null },
    },
    data: { cancelNoticeSeenAt: new Date() },
  });
  revalidatePath("/perfil");
  revalidatePath("/agendar");
  revalidatePath("/cortes");
  return { ok: true, data: undefined };
}

export async function adminRescheduleAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const parsed = z
    .object({
      appointmentId: z.string().min(1),
      dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      startMin: z.number().int(),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dados inválidos." };

  const moved = await rescheduleBooking({
    appointmentId: parsed.data.appointmentId,
    actorId: admin.id,
    actorRole: "ADMIN",
    dateISO: parsed.data.dateISO,
    startMin: parsed.data.startMin,
  });
  if (!moved.ok) return moved;
  revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
  revalidatePath("/perfil");
  return { ok: true, data: { id: moved.appointment.id } };
}

export async function toggleBlockSlotAction(dateISO: string, startMin: number): Promise<ActionResult<{ blocked: boolean }>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return { ok: false, error: "Data inválida." };

  const { dateOnly } = await import("@/lib/datetime");
  const day = dateOnly(dateISO);
  const existing = await prisma.blockedSlot.findFirst({
    where: { date: day, startMin },
  });

  if (existing) {
    await prisma.blockedSlot.delete({ where: { id: existing.id } });
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
    revalidatePath("/agendar");
    return { ok: true, data: { blocked: false } };
  }

  const taken = await prisma.appointment.findFirst({
    where: { date: day, startMin, status: { in: ["PENDING", "SCHEDULED", "DONE"] } },
  });
  if (taken) return { ok: false, error: "Este horário já está ocupado." };

  await prisma.blockedSlot.create({
    data: { date: day, startMin, reason: "Bloqueado pela barbearia" },
  });
  revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
  revalidatePath("/agendar");
  return { ok: true, data: { blocked: true } };
}
