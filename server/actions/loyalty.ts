"use server";

import { revalidatePath } from "next/cache";
import { getLoyaltyForUser } from "@/lib/loyalty";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import type { ActionResult } from "@/lib/utils";

export async function redeemLoyaltyAction(userId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const progress = await getLoyaltyForUser(userId);
  if (!progress) return { ok: false, error: "O cartão fidelidade está desligado." };
  if (!progress.rewardReady) return { ok: false, error: "Este cliente ainda não completou o cartão." };

  await prisma.loyaltyRedemption.create({ data: { userId, reward: progress.reward, lastVisitAt: progress.earnedThrough } });
  await prisma.notification.create({
    data: {
      userId,
      title: "Prêmio resgatado",
      body: `Você usou o prêmio do cartão fidelidade: ${progress.reward}. Um novo cartão começou.`,
      href: "/agendar",
    },
  });
  revalidatePath("/admin/clientes");
  revalidatePath("/perfil");
  revalidatePath("/agendar");
  return { ok: true, data: undefined };
}
