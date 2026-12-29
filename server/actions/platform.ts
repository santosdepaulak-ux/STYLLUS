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
import { platformDb } from "@/lib/prisma";
import { isValidShopSlug, normalizeShopSlug } from "@/lib/shop-path";
import { createShop } from "@/lib/shop-registry";
import { extendAccess } from "@/lib/tenant";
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
    await createShop({ slug, name: data.name, ownerName: data.ownerName, ownerPhone, pin: data.pin });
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

const manageSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["pay", "suspend", "reactivate", "unlimited"]),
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
    case "pay":
      await platformDb.shop.update({ where, data: { status: "ACTIVE", accessUntil: extendAccess(shop.accessUntil, now), lastPaidAt: now } });
      break;
    case "suspend":
      await platformDb.shop.update({ where, data: { status: "SUSPENDED" } });
      break;
    case "reactivate":
      await platformDb.shop.update({ where, data: { status: shop.lastPaidAt || !shop.accessUntil ? "ACTIVE" : "TRIAL" } });
      break;
    case "unlimited":
      await platformDb.shop.update({ where, data: { status: "ACTIVE", accessUntil: null } });
      break;
  }
  revalidatePath("/plataforma");
  return { ok: true, data: undefined };
}
