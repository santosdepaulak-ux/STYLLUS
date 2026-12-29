import Link from "@/components/tenant/link";
import { Button } from "@/components/ui/button";
import { PaymentBadge } from "@/components/ui/payment-badge";
import { formatShortDate, todayISO } from "@/lib/datetime";
import type { ClientPlan } from "@/lib/plans";

function shortDate(iso: string) {
  return formatShortDate(todayISO(new Date(iso)));
}

export function PlanStatus({ plan }: { plan: ClientPlan | null }) {
  if (!plan) {
    return (
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
        <div>
          <h2 className="text-2xl">Plano mensal</h2>
          <p className="text-sm text-muted">Assine um plano e pague menos pelos seus cortes.</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/planos">Ver planos</Link>
        </Button>
      </section>
    );
  }
  return (
    <section
      className={`space-y-1 rounded-xl border p-4 ${plan.active ? "border-2 border-success bg-success/10" : "border-2 border-warning bg-warning/10"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl">{plan.planName}</h2>
        <PaymentBadge status={plan.status} />
      </div>
      {plan.active ? (
        <>
          <p className="text-sm text-ink">Válido até {plan.endsAt ? shortDate(plan.endsAt) : "-"}.</p>
          <p className="text-sm text-ink">
            {plan.remaining === null ? "Atendimentos ilimitados." : `${plan.remaining} de ${plan.usesLimit} atendimentos restantes.`}
          </p>
        </>
      ) : (
        <p className="text-sm text-ink">A barbearia vai confirmar o pagamento para liberar o plano.</p>
      )}
    </section>
  );
}
