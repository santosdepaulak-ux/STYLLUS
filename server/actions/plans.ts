"use server";

import { shopPath } from "@/lib/tenant";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getFeatures } from "@/lib/features";
import { formatBRL, parseBRLToCents } from "@/lib/money";
import { notifyAdmins } from "@/lib/notifications";
import { whatsappHref } from "@/lib/phone";
import { addDays } from "@/lib/plan-rules";
import { expireSubscriptions } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/session";
import { getShopWhatsapp } from "@/lib/shop-contact";
import { planCardMessage, planPixPaidMessage } from "@/lib/shop-message";
import type { ActionResult } from "@/lib/utils";

const planSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Informe o nome do plano.").max(60),
  description: z.string().trim().min(4, "Descreva o que o plano inclui.").max(280),
  price: z.string().trim().min(1, "Informe o valor."),
  durationDays: z.number().int().min(1, "O plano precisa durar pelo menos 1 dia.").max(366),
  usesLimit: z.number().int().min(0, "O número de atendimentos não pode ser negativo.").max(100),
  serviceIds: z.array(z.string().min(1)).max(50),
});

function revalidatePlans() {
  revalidatePath("/planos");
  revalidatePath("/admin/planos");
  revalidatePath("/admin/financas");
  revalidatePath("/agendar");
  revalidatePath("/perfil");
}

export async function savePlanAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const parsed = planSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const priceCents = parseBRLToCents(parsed.data.price);
  if (priceCents === null) return { ok: false, error: "Informe um valor válido, como 120,00." };

  const data = {
    name: parsed.data.name,
    description: parsed.data.description,
    priceCents,
    durationDays: parsed.data.durationDays,
    usesLimit: parsed.data.usesLimit,
    serviceIds: parsed.data.serviceIds.join(","),
  };
  if (parsed.data.id) {
    const exists = await prisma.plan.findUnique({ where: { id: parsed.data.id } });
    if (!exists) return { ok: false, error: "Plano não encontrado." };
    await prisma.plan.update({ where: { id: exists.id }, data });
  } else {
    await prisma.plan.create({ data: { ...data, active: true } });
  }
  revalidatePlans();
  return { ok: true, data: undefined };
}

export async function togglePlanAction(planId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (!plan) return { ok: false, error: "Plano não encontrado." };
  await prisma.plan.update({ where: { id: plan.id }, data: { active: !plan.active } });
  revalidatePlans();
  return { ok: true, data: undefined };
}

const subscribeSchema = z.object({
  planId: z.string().min(1),
  method: z.enum(["CARD", "PIX"]),
});

export async function subscribePlanAction(formData: FormData) {
  const user = await requireUser();
  if (!user) redirect(await shopPath("/entrar"));
  const parsed = subscribeSchema.safeParse({ planId: formData.get("planId"), method: formData.get("method") });
  if (!parsed.success) redirect(await shopPath("/planos"));

  const features = await getFeatures();
  if (!features.plans) redirect(await shopPath("/agendar"));

  const plan = await prisma.plan.findFirst({ where: { id: parsed.data.planId, active: true } });
  if (!plan) redirect(await shopPath("/planos"));

  await expireSubscriptions();
  const active = await prisma.subscription.findFirst({ where: { userId: user.id, status: "ACTIVE" } });
  if (active) redirect(await shopPath("/planos?ativo=1"));

  const pending = await prisma.subscription.findFirst({
    where: { userId: user.id, planId: plan.id, status: "PENDING" },
  });
  const snapshot = {
    planName: plan.name,
    priceCents: plan.priceCents,
    durationDays: plan.durationDays,
    usesLimit: plan.usesLimit,
    serviceIds: plan.serviceIds,
    paymentMethod: parsed.data.method,
  };
  if (pending) {
    await prisma.subscription.update({ where: { id: pending.id }, data: snapshot });
  } else {
    await prisma.subscription.create({
      data: { userId: user.id, planId: plan.id, status: "PENDING", ...snapshot },
    });
  }
  await notifyAdmins(
    "Nova assinatura de plano",
    `${user.name} quer o plano ${plan.name} (${formatBRL(plan.priceCents)}) no ${parsed.data.method === "PIX" ? "Pix" : "cartão"}.`,
    "/admin/planos",
  );
  revalidatePlans();

  const message = parsed.data.method === "PIX" ? planPixPaidMessage(plan.name) : planCardMessage(plan.name);
  redirect(await shopPath(whatsappHref(await getShopWhatsapp(), message)));
}

export async function updateSubscriptionAction(
  subscriptionId: string,
  action: "ACTIVATE" | "CANCEL",
): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const subscription = await prisma.subscription.findUnique({ where: { id: subscriptionId } });
  if (!subscription) return { ok: false, error: "Assinatura não encontrada." };

  if (action === "ACTIVATE") {
    if (subscription.status !== "PENDING") return { ok: false, error: "Esta assinatura já foi respondida." };
    const now = new Date();
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: "ACTIVE", paidAt: now, startsAt: now, endsAt: addDays(now, subscription.durationDays) },
    });
    await prisma.notification.create({
      data: {
        userId: subscription.userId,
        title: "Plano ativado",
        body: `Seu plano ${subscription.planName} está ativo por ${subscription.durationDays} dias.`,
        href: "/planos",
      },
    });
  } else {
    if (subscription.status !== "PENDING" && subscription.status !== "ACTIVE") {
      return { ok: false, error: "Esta assinatura não pode ser cancelada." };
    }
    await prisma.subscription.update({ where: { id: subscription.id }, data: { status: "CANCELED" } });
    await prisma.notification.create({
      data: {
        userId: subscription.userId,
        title: "Plano cancelado",
        body: `O plano ${subscription.planName} foi cancelado pela barbearia.`,
        href: "/planos",
      },
    });
  }
  revalidatePlans();
  return { ok: true, data: undefined };
}
