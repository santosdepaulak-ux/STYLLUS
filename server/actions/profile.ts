"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/phone";
import { requireUser } from "@/lib/session";
import type { ActionResult } from "@/lib/utils";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(80),
  phone: z.string().min(8, "Informe um telefone válido."),
});

const pinSchema = z.object({
  currentPin: z.string().regex(/^\d{4}$/, "Informe o PIN atual."),
  newPin: z.string().regex(/^\d{4}$/, "O novo PIN deve ter 4 dígitos."),
  confirmPin: z.string().regex(/^\d{4}$/, "Confirme o novo PIN."),
});

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Faça login para continuar." };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { ok: false, error: "Informe um telefone brasileiro válido." };

  const duplicate = await prisma.user.findFirst({
    where: { phone, id: { not: user.id } },
  });
  if (duplicate) {
    return { ok: false, error: "Este telefone já está em uso por outro cliente." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, phone },
  });
  revalidatePath("/perfil");
  return { ok: true, data: undefined };
}

export async function changePinAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Faça login para continuar." };

  const parsed = pinSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (parsed.data.newPin !== parsed.data.confirmPin) {
    return { ok: false, error: "Os PINs novos não coincidem." };
  }

  const valid = await bcrypt.compare(parsed.data.currentPin, user.pinHash);
  if (!valid) return { ok: false, error: "PIN atual incorreto." };

  await prisma.user.update({
    where: { id: user.id },
    data: { pinHash: await bcrypt.hash(parsed.data.newPin, 10) },
  });
  return { ok: true, data: undefined };
}

export async function loadMoreHistoryAction(skip: number) {
  const user = await requireUser();
  if (!user) return { ok: false as const, error: "Faça login para continuar." };

  const items = await prisma.appointment.findMany({
    where: {
      userId: user.id,
      status: { in: ["DONE", "CANCELED", "NO_SHOW"] },
    },
    include: { service: true },
    orderBy: [{ date: "desc" }, { startMin: "desc" }],
    skip,
    take: 8,
  });

  return {
    ok: true as const,
    data: items.map((item) => ({
      id: item.id,
      dateISO: item.date.toISOString().slice(0, 10),
      startMin: item.startMin,
      serviceName: item.service.name,
      priceCents: item.priceCents,
      fromPlan: Boolean(item.subscriptionId),
      status: item.status,
      cancelReason: item.cancelReason,
    })),
  };
}
