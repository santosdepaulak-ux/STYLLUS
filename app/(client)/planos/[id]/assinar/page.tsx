import Link from "@/components/tenant/link";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/money";
import { requireActivePlan } from "@/lib/plan-page";
import { subscribePlanAction } from "@/server/actions/plans";

export default async function SubscribePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = await requireActivePlan(id);

  return (
    <div className="space-y-4 animate-rise">
      <div>
        <h1 className="text-4xl">Assinar</h1>
        <p className="text-sm text-muted">Escolha a forma de pagamento.</p>
      </div>
      <section className="space-y-1 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-2xl">{plan.name}</h2>
        <p className="font-display text-3xl text-blue">{formatBRL(plan.priceCents)}</p>
        <p className="text-sm text-muted">{plan.durationDays} dias de acesso</p>
      </section>
      <div className="grid gap-3">
        <form action={subscribePlanAction}>
          <input type="hidden" name="planId" value={plan.id} />
          <input type="hidden" name="method" value="CARD" />
          <Button type="submit" className="w-full">Cartão</Button>
        </form>
        <Button asChild variant="outline">
          <Link href={`/planos/${plan.id}/pix`}>Pix</Link>
        </Button>
      </div>
      <Button asChild variant="ghost">
        <Link href="/planos">Voltar aos planos</Link>
      </Button>
    </div>
  );
}
