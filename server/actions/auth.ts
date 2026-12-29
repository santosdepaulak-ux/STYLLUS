"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { looksLikeUsername, normalizeAdminUsername } from "@/lib/login-id";
import { normalizePhone } from "@/lib/phone";
import { getCurrentShop, shopIsOpen, shopPath } from "@/lib/tenant";
import type { ActionResult } from "@/lib/utils";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome completo.").max(80),
  phone: z.string().min(8, "Informe um telefone válido."),
  pin: z.string().regex(/^\d{4}$/, "O PIN deve ter 4 dígitos."),
  confirmPin: z.string().regex(/^\d{4}$/, "Confirme o PIN com 4 dígitos."),
});

const loginSchema = z.object({
  phone: z.string().trim().min(1, "Informe o telefone ou o usuário."),
  pin: z.string().regex(/^\d{4}$/, "O PIN deve ter 4 dígitos."),
});

export async function registerAction(input: unknown): Promise<ActionResult<{ role: "CLIENT" | "ADMIN" }>> {
  const shop = await getCurrentShop();
  if (!shopIsOpen(shop)) return { ok: false, error: "Esta barbearia está indisponível no momento." };
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (parsed.data.pin !== parsed.data.confirmPin) {
    return { ok: false, error: "Os PINs não coincidem." };
  }
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) {
    return { ok: false, error: "Informe um telefone brasileiro válido." };
  }

  const existing = await prisma.user.findFirst({ where: { phone } });
  if (existing) {
    return { ok: false, error: "Este telefone já está cadastrado. Entre com seu PIN." };
  }

  const pinHash = await bcrypt.hash(parsed.data.pin, 10);
  await prisma.user.create({
    data: {
      name: parsed.data.name,
      phone,
      pinHash,
      role: "CLIENT",
    },
  });

  try {
    await signIn("credentials", {
      phone,
      pin: parsed.data.pin,
      shop: shop.slug,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "Cadastro feito, mas não foi possível entrar. Tente o login." };
    }
    throw error;
  }

  return { ok: true, data: { role: "CLIENT" } };
}

export async function loginAction(input: unknown): Promise<ActionResult<{ role: "CLIENT" | "ADMIN" }>> {
  const shop = await getCurrentShop();
  if (!shopIsOpen(shop)) return { ok: false, error: "Esta barbearia está indisponível no momento." };
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  const username = normalizeAdminUsername(parsed.data.phone);
  const phone = username ? null : normalizePhone(parsed.data.phone);
  if (!username && !phone) {
    return {
      ok: false,
      error: looksLikeUsername(parsed.data.phone)
        ? "Usuário ou PIN incorretos."
        : "Informe um telefone brasileiro válido.",
    };
  }

  const user = username
    ? await prisma.user.findFirst({ where: { username } })
    : await prisma.user.findFirst({ where: { phone: phone ?? "" } });
  if (!user || (username && user.role !== "ADMIN")) {
    return { ok: false, error: username ? "Usuário ou PIN incorretos." : "Telefone ou PIN incorretos." };
  }
  const valid = await bcrypt.compare(parsed.data.pin, user.pinHash);
  if (!valid) {
    return { ok: false, error: username ? "Usuário ou PIN incorretos." : "Telefone ou PIN incorretos." };
  }

  try {
    await signIn("credentials", {
      phone: username ?? phone,
      pin: parsed.data.pin,
      shop: shop.slug,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "Telefone ou PIN incorretos." };
    }
    throw error;
  }

  return { ok: true, data: { role: user.role } };
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: await shopPath("/entrar") });
}
