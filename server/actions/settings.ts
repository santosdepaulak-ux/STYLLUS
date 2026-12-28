"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import type { ActionResult } from "@/lib/utils";

const settingsSchema = z.object({
  systemMode: z.enum(["COMPLEX", "SIMPLE", "CUSTOM"]),
  featureServices: z.boolean(),
  featureCatalog: z.boolean(),
  featureProfile: z.boolean(),
  featureRequests: z.boolean(),
  featureShop: z.boolean(),
  pixKey: z.string().trim().max(140, "A chave Pix deve ter no máximo 140 caracteres."),
  shopWhatsapp: z.string().trim().max(20),
  openMin: z.number().int().min(0).max(1439),
  closeMin: z.number().int().min(1).max(1440),
  closedWeekdays: z.array(z.number().int().min(0).max(6)).max(7),
  cancelCutoffHours: z.number().int().min(0, "A antecedência não pode ser negativa.").max(168),
  remindersEnabled: z.boolean(),
  loyaltyEnabled: z.boolean(),
  loyaltyGoal: z.number().int().min(1, "A meta do cartão precisa ser de pelo menos 1 atendimento.").max(100),
  loyaltyReward: z.string().trim().min(2, "Escreva o prêmio do cartão fidelidade.").max(80),
  loyaltyServiceIds: z.array(z.string().min(1)).max(50),
  loyaltyExpiryDays: z.number().int().min(0).max(3650),
  loyaltyCountPlan: z.boolean(),
  plansEnabled: z.boolean(),
});

export async function saveSystemSettingsAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };

  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Configuração inválida." };
  }
  const data = parsed.data;

  const current = await prisma.setting.findUnique({ where: { id: 1 } });
  const slotMin = current?.slotMin ?? 60;
  if (data.closeMin - data.openMin < slotMin) {
    return { ok: false, error: "O fechamento precisa ser pelo menos 1 hora depois da abertura." };
  }

  let shopWhatsapp = "";
  if (data.shopWhatsapp) {
    const normalized = normalizePhone(data.shopWhatsapp);
    if (!normalized) return { ok: false, error: "Informe um WhatsApp válido, com DDD." };
    shopWhatsapp = normalized;
  }

  const values = {
    systemMode: data.systemMode,
    featureServices: data.featureServices,
    featureCatalog: data.featureCatalog,
    featureProfile: data.featureProfile,
    featureRequests: data.featureRequests,
    featureShop: data.featureShop,
    pixKey: data.pixKey,
    shopWhatsapp,
    openMin: data.openMin,
    closeMin: data.closeMin,
    closedWeekdays: [...new Set(data.closedWeekdays)].sort().join(","),
    cancelCutoffMin: data.cancelCutoffHours * 60,
    remindersEnabled: data.remindersEnabled,
    loyaltyEnabled: data.loyaltyEnabled,
    loyaltyGoal: data.loyaltyGoal,
    loyaltyReward: data.loyaltyReward,
    loyaltyServiceIds: data.loyaltyServiceIds.join(","),
    loyaltyExpiryDays: data.loyaltyExpiryDays,
    loyaltyCountPlan: data.loyaltyCountPlan,
    plansEnabled: data.plansEnabled,
  };

  await prisma.setting.upsert({
    where: { id: 1 },
    update: values,
    create: { id: 1, ...values },
  });

  revalidatePath("/", "layout");
  return { ok: true, data: undefined };
}
