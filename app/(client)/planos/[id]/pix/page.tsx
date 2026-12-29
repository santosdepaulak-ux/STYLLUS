import Link from "@/components/tenant/link";
import { PixKey } from "@/components/client/pix-key";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/money";
import { requireActivePlan } from "@/lib/plan-page";
import { prisma } from "@/lib/prisma";
import { subscribePlanAction } from "@/server/actions/plans";

export default async function PlanPixPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = await requireActivePlan(id);
  const settings = await prisma.setting.findUnique({ where: { id: 1 } });
  const pixKey = settings?.pixKey?.trim() ?? "";

  return (
    <div className="space-y-4 animate-rise">
      <div>
        <h1 className="text-4xl">Pix</h1>
        <p className="text-sm text-muted">Pague o plano {plan.name} com a chave abaixo.</p>
      </div>
      <section className="rounded-xl border border-line bg-surface p-4">
        <p className="text-sm text-muted">Valor</p>
        <p className="font-display text-3xl text-blue">{formatBRL(plan.priceCents)}</p>
      </section>
      {pixKey ? (
        <>
          <PixKey value={pixKey} />
          <form action={subscribePlanAction}>
            <input type="hidden" name="planId" value={plan.id} />
            <input type="hidden" name="method" value="PIX" />
            <Button type="submit" className="w-full">Já paguei</Button>
          </form>
        </>
      ) : (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          A chave Pix ainda não foi cadastrada. Fale com a barbearia.
        </p>
      )}
      <Button asChild variant="ghost">
        <Link href={`/planos/${plan.id}/assinar`}>Voltar</Link>
      </Button>
    </div>
  );
}
