"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dateOnly, todayISO } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import type { ActionResult } from "@/lib/utils";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

function revalidateSchedule() {
  revalidatePath("/perfil");
  revalidatePath("/agendar");
  revalidatePath("/admin/agenda");
  revalidatePath("/admin/pedidos");
}

export async function markDayOffAction(dateISO: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const parsed = dateSchema.safeParse(dateISO);
  if (!parsed.success) return { ok: false, error: "Data inválida." };
  if (parsed.data < todayISO()) return { ok: false, error: "Não é possível marcar folga em dia passado." };

  const day = dateOnly(parsed.data);
  const active = await prisma.appointment.findFirst({
    where: { date: day, status: { in: ["PENDING", "SCHEDULED"] } },
  });
  if (active) {
    return { ok: false, error: "Cancele os pedidos e horários deste dia antes de marcar folga." };
  }

  const existing = await prisma.dayOff.findFirst({ where: { date: day } });
  if (!existing) {
    await prisma.dayOff.create({ data: { date: day, reason: "Folga" } });
  }
  revalidateSchedule();
  return { ok: true, data: undefined };
}

export async function removeDayOffAction(dateISO: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const parsed = dateSchema.safeParse(dateISO);
  if (!parsed.success) return { ok: false, error: "Data inválida." };

  await prisma.dayOff.deleteMany({ where: { date: dateOnly(parsed.data) } });
  revalidateSchedule();
  return { ok: true, data: undefined };
}
