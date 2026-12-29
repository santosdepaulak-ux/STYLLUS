import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function requirePlansClient() {
  const user = await requireUser();
  if (!user) redirect(await shopPath("/entrar"));
  if (user.role === "ADMIN") redirect(await shopPath("/admin/planos"));
  const features = await getFeatures();
  if (!features.plans) redirect(await shopPath(features.profile ? "/perfil" : "/agendar"));
  return user;
}

export async function requireActivePlan(planId: string) {
  await requirePlansClient();
  const plan = await prisma.plan.findFirst({ where: { id: planId, active: true } });
  if (!plan) redirect(await shopPath("/planos"));
  return plan;
}
