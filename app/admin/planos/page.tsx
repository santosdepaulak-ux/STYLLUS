import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { PlansBoard } from "@/components/admin/plans-board";
import { getFeatures } from "@/lib/features";
import { splitIds } from "@/lib/plan-rules";
import { countPlanUses, expireSubscriptions } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminPlansPage() {
  const admin = await requireAdmin();
  if (!admin) redirect(await shopPath("/perfil"));
  const features = await getFeatures();
  if (!features.plans) redirect(await shopPath("/admin/configuracoes"));

  await expireSubscriptions();
  const [plans, services, subscriptions] = await Promise.all([
    prisma.plan.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.subscription.findMany({
      where: { status: { in: ["PENDING", "ACTIVE"] } },
      orderBy: [{ status: "desc" }, { createdAt: "desc" }],
      include: { user: true },
    }),
  ]);
  const uses = await Promise.all(subscriptions.map((item) => countPlanUses(item.id)));

  return (
    <PlansBoard
      services={services.map((service) => ({ id: service.id, name: service.name }))}
      plans={plans.map((plan) => ({
        id: plan.id,
        name: plan.name,
        description: plan.description,
        priceCents: plan.priceCents,
        durationDays: plan.durationDays,
        usesLimit: plan.usesLimit,
        serviceIds: splitIds(plan.serviceIds),
        active: plan.active,
      }))}
      subscriptions={subscriptions.map((item, index) => ({
        id: item.id,
        planName: item.planName,
        priceCents: item.priceCents,
        status: item.status,
        paymentMethod: item.paymentMethod,
        endsAt: item.endsAt ? item.endsAt.toISOString() : null,
        usesLimit: item.usesLimit,
        used: uses[index],
        clientName: item.user.name,
        clientPhone: item.user.phone,
      }))}
    />
  );
}
