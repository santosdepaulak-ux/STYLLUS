"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { signIn } from "@/auth";
import { normalizePhone } from "@/lib/phone";
import {
  endPlatformSession,
  isPlatformAdmin,
  platformConfigured,
  platformPasswordMatches,
  startPlatformSession,
  tooManyAttempts,
} from "@/lib/platform-auth";
import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";
import { getPlatformSettings } from "@/lib/platform-settings";
import { platformDb } from "@/lib/prisma";
import { DEFAULT_SHOP_ID } from "@/lib/shop-path";
import { isValidShopSlug, normalizeShopSlug } from "@/lib/shop-path";
import { createShop } from "@/lib/shop-registry";
import { addDays, extendAccess, shopAccess } from "@/lib/tenant";
import type { ActionResult } from "@/lib/utils";

async function clientKey(scope: string) {
  const list = await headers();
  const ip = list.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return `${scope}:${ip}`;
}

const createSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da barbearia.").max(40, "Use um nome com até 40 letras."),
  slug: z.string().min(1, "Escolha o link da barbearia."),
  ownerName: z.string().trim().min(2, "Informe seu nome.").max(80),
  phone: z.string().min(8, "Informe um telefone válido."),
  pin: z.string().regex(/^\d{4}$/, "O PIN deve ter 4 dígitos."),
  confirmPin: z.string().regex(/^\d{4}$/, "Confirme o PIN com 4 dígitos."),
});

export async function createShopAction(input: unknown): Promise<ActionResult<{ slug: string }>> {
  const platform = await getPlatformSettings();
  if (!platform.signupsOpen) return { ok: false, error: "Os novos cadastros estão pausados no momento. Fale com o suporte." };
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const data = parsed.data;
  if (data.pin !== data.confirmPin) return { ok: false, error: "Os PINs não coincidem." };
  const ownerPhone = normalizePhone(data.phone);
  if (!ownerPhone) return { ok: false, error: "Informe um telefone brasileiro válido." };
  const slug = normalizeShopSlug(data.slug);
  if (!isValidShopSlug(slug)) return { ok: false, error: "Escolha outro link, com pelo menos 3 letras ou números." };
  if (await platformDb.shop.findUnique({ where: { slug }, select: { id: true } })) {
    return { ok: false, error: "Esse link já está em uso. Escolha outro." };
  }
  if (tooManyAttempts(await clientKey("create"), 5, 60 * 60 * 1000)) {
    return { ok: false, error: "Muitos cadastros seguidos. Tente novamente mais tarde." };
  }
  try {
    await createShop({ slug, name: data.name, ownerName: data.ownerName, ownerPhone, pin: data.pin, trialDays: platform.trialDays });
  } catch (error) {
    console.error("Falha ao criar barbearia:", error);
    return { ok: false, error: "Não foi possível criar a barbearia. Confira o link e tente de novo." };
  }
  await signIn("credentials", { phone: ownerPhone, pin: data.pin, shop: slug, redirect: false });
  return { ok: true, data: { slug } };
}

export async function platformLoginAction(password: unknown): Promise<ActionResult> {
  if (!platformConfigured()) return { ok: false, error: "O acesso da plataforma ainda não foi configurado." };
  if (tooManyAttempts(await clientKey("platform"), 8, 15 * 60 * 1000)) {
    return { ok: false, error: "Muitas tentativas. Aguarde alguns minutos." };
  }
  if (typeof password !== "string" || !platformPasswordMatches(password)) {
    return { ok: false, error: "Senha incorreta." };
  }
  await startPlatformSession();
  revalidatePath("/plataforma");
  return { ok: true, data: undefined };
}

export async function platformLogoutAction(): Promise<void> {
  await endPlatformSession();
  revalidatePath("/plataforma");
}

function refresh() {
  revalidatePath("/plataforma");
  revalidatePath("/", "layout");
}

const cents = z.number().int().min(0).max(10_000_000);

export async function recordPaymentAction(input: unknown): Promise<ActionResult> {
  if (!(await isPlatformAdmin())) return { ok: false, error: "Acesso restrito." };
  const parsed = z.object({ id: z.string().min(1), amountCents: cents, days: z.number().int().min(1).max(366) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Informe o valor e os dias do pagamento." };
  const shop = await platformDb.shop.findUnique({ where: { id: parsed.data.id } });
  if (!shop) return { ok: false, error: "Barbearia não encontrada." };
  const now = new Date();
  await platformDb.$transaction([
    platformDb.shop.update({
      where: { id: shop.id },
      data: { status: "ACTIVE", accessUntil: extendAccess(shop.accessUntil, now, parsed.data.days), lastPaidAt: now },
    }),
    platformDb.platformPayment.create({ data: { shopId: shop.id, shopName: shop.name, amountCents: parsed.data.amountCents, days: parsed.data.days, paidAt: now } }),
  ]);
  refresh();
  return { ok: true, data: undefined };
}

export async function undoPaymentAction(id: unknown): Promise<ActionResult> {
  if (!(await isPlatformAdmin())) return { ok: false, error: "Acesso restrito." };
  if (typeof id !== "string") return { ok: false, error: "Pagamento inválido." };
  const payment = await platformDb.platformPayment.findUnique({ where: { id } });
  if (!payment) return { ok: false, error: "Pagamento não encontrado." };
  const shop = await platformDb.shop.findUnique({ where: { id: payment.shopId } });
  await platformDb.platformPayment.delete({ where: { id } });
  if (shop) {
    const previous = await platformDb.platformPayment.findFirst({ where: { shopId: shop.id }, orderBy: { paidAt: "desc" } });
    await platformDb.shop.update({
      where: { id: shop.id },
      data: {
        lastPaidAt: previous?.paidAt ?? null,
        accessUntil: shop.accessUntil ? addDays(shop.accessUntil, -payment.days) : null,
        status: shop.status === "ACTIVE" && !previous ? "TRIAL" : shop.status,
      },
    });
  }
  refresh();
  return { ok: true, data: undefined };
}

const manageSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["trial", "suspend", "reactivate", "unlimited"]),
});

export async function manageShopAction(input: unknown): Promise<ActionResult> {
  if (!(await isPlatformAdmin())) return { ok: false, error: "Acesso restrito." };
  const parsed = manageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Ação inválida." };
  const shop = await platformDb.shop.findUnique({ where: { id: parsed.data.id } });
  if (!shop) return { ok: false, error: "Barbearia não encontrada." };
  const now = new Date();
  const where = { id: shop.id };
  switch (parsed.data.action) {
    case "trial":
      await platformDb.shop.update({
        where,
        data: { status: shop.lastPaidAt ? "ACTIVE" : "TRIAL", accessUntil: extendAccess(shop.accessUntil, now, 7) },
      });
      break;
    case "suspend":
      await platformDb.shop.update({ where, data: { status: "SUSPENDED" } });
      break;
    case "reactivate": {
      const status = shop.lastPaidAt || !shop.accessUntil ? "ACTIVE" : "TRIAL";
      const expired = shopAccess({ status, accessUntil: shop.accessUntil }, now) === "expired";
      await platformDb.shop.update({ where, data: { status, ...(expired ? { accessUntil: addDays(now, 3) } : {}) } });
      break;
    }
    case "unlimited":
      await platformDb.shop.update({ where, data: { status: "ACTIVE", accessUntil: null } });
      break;
  }
  refresh();
  return { ok: true, data: undefined };
}

export async function updateShopAccountAction(input: unknown): Promise<ActionResult> {
  if (!(await isPlatformAdmin())) return { ok: false, error: "Acesso restrito." };
  const parsed = z.object({ id: z.string().min(1), monthlyFeeCents: cents.nullable(), notes: z.string().trim().max(1000) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dados inválidos." };
  const { id, ...data } = parsed.data;
  const result = await platformDb.shop.updateMany({ where: { id }, data });
  if (result.count === 0) return { ok: false, error: "Barbearia não encontrada." };
  revalidatePath("/plataforma");
  return { ok: true, data: undefined };
}

export async function resetOwnerPinAction(id: unknown): Promise<ActionResult<{ pin: string; phone: string }>> {
  if (!(await isPlatformAdmin())) return { ok: false, error: "Acesso restrito." };
  if (typeof id !== "string") return { ok: false, error: "Barbearia inválida." };
  const owner = await platformDb.user.findFirst({ where: { shopId: id, role: "ADMIN" }, orderBy: { createdAt: "asc" } });
  if (!owner) return { ok: false, error: "Dono não encontrado." };
  const pin = String(randomInt(1000, 10000));
  await platformDb.user.update({ where: { id: owner.id }, data: { pinHash: await bcrypt.hash(pin, 10) } });
  return { ok: true, data: { pin, phone: owner.phone } };
}

export async function deleteShopAction(input: unknown): Promise<ActionResult> {
  if (!(await isPlatformAdmin())) return { ok: false, error: "Acesso restrito." };
  const parsed = z.object({ id: z.string().min(1), confirm: z.string() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Ação inválida." };
  const shop = await platformDb.shop.findUnique({ where: { id: parsed.data.id } });
  if (!shop) return { ok: false, error: "Barbearia não encontrada." };
  if (shop.id === DEFAULT_SHOP_ID) return { ok: false, error: "A barbearia de demonstração não pode ser excluída." };
  if (parsed.data.confirm !== shop.slug) return { ok: false, error: "Digite o link da barbearia para confirmar." };
  const where = { shopId: shop.id };
  await platformDb.$transaction([
    platformDb.appointment.deleteMany({ where }),
    platformDb.subscription.deleteMany({ where }),
    platformDb.plan.deleteMany({ where }),
    platformDb.shopOrder.deleteMany({ where }),
    platformDb.product.deleteMany({ where }),
    platformDb.loyaltyRedemption.deleteMany({ where }),
    platformDb.pushSubscription.deleteMany({ where }),
    platformDb.notification.deleteMany({ where }),
    platformDb.user.deleteMany({ where }),
    platformDb.service.deleteMany({ where }),
    platformDb.haircut.deleteMany({ where }),
    platformDb.setting.deleteMany({ where }),
    platformDb.expense.deleteMany({ where }),
    platformDb.mediaFile.deleteMany({ where }),
    platformDb.dayOff.deleteMany({ where }),
    platformDb.blockedSlot.deleteMany({ where }),
    platformDb.shop.delete({ where: { id: shop.id } }),
  ]);
  refresh();
  return { ok: true, data: undefined };
}

export async function savePlatformSettingsAction(input: unknown): Promise<ActionResult> {
  if (!(await isPlatformAdmin())) return { ok: false, error: "Acesso restrito." };
  const parsed = z
    .object({
      defaultFeeCents: cents,
      monthlyCostCents: cents,
      trialDays: z.number().int().min(1).max(60),
      signupsOpen: z.boolean(),
      announcement: z.string().trim().max(280),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira os valores. O teste deve ter de 1 a 60 dias." };
  await platformDb.platformSetting.upsert({ where: { id: "main" }, create: { id: "main", ...parsed.data }, update: parsed.data });
  refresh();
  return { ok: true, data: undefined };
}
