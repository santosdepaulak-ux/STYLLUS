import Link from "@/components/tenant/link";
import { PlanStatus } from "@/components/client/plan-status";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/money";
import { requirePlansClient } from "@/lib/plan-page";
import { splitIds } from "@/lib/plan-rules";
import { getClientPlan } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ ativo?: string }> }) {
  const user = await requirePlansClient();
  const params = await searchParams;
  const [plans, services, current] = await Promise.all([
    prisma.plan.findMany({ where: { active: true }, orderBy: { priceCents: "asc" } }),
    prisma.service.findMany({ where: { active: true }, select: { id: true, name: true } }),
    getClientPlan(user.id),
  ]);

  return (
    <div className="space-y-4 animate-rise">
      <div>
        <h1 className="text-4xl">Planos</h1>
        <p className="text-sm text-muted">Assine e use seus atendimentos durante o período do plano.</p>
      </div>
      {params.ativo && (
        <p className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-ink" role="alert">
          Você já tem um plano ativo. Uma nova assinatura fica disponível quando ele terminar.
        </p>
      )}
      {current && <PlanStatus plan={current} />}
      {plans.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Nenhum plano disponível agora.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {plans.map((plan) => {
            const ids = splitIds(plan.serviceIds);
            const included = ids.length === 0
              ? "Todos os serviços"
              : services.filter((service) => ids.includes(service.id)).map((service) => service.name).join(", ");
            return (
              <li key={plan.id} className="space-y-3 rounded-xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-2xl">{plan.name}</h2>
                  <p className="font-display text-3xl text-blue">{formatBRL(plan.priceCents)}</p>
                </div>
                <p className="text-sm text-muted">{plan.description}</p>
                <ul className="space-y-1 text-sm text-ink">
                  <li>{plan.durationDays} dias de acesso</li>
                  <li>{plan.usesLimit === 0 ? "Atendimentos ilimitados" : `${plan.usesLimit} atendimentos`}</li>
                  <li>{included}</li>
                </ul>
                {!current?.active && (
                  <Button asChild className="w-full">
                    <Link href={`/planos/${plan.id}/assinar`}>Assinar</Link>
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
