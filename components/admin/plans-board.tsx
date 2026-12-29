"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "@/components/tenant/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaymentBadge, paymentMethodLabel } from "@/components/ui/payment-badge";
import { Textarea } from "@/components/ui/textarea";
import { formatBRL } from "@/lib/money";
import { formatPhone, whatsappHref } from "@/lib/phone";
import { savePlanAction, togglePlanAction, updateSubscriptionAction } from "@/server/actions/plans";

type Plan = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  durationDays: number;
  usesLimit: number;
  serviceIds: string[];
  active: boolean;
};

type SubscriptionRow = {
  id: string;
  planName: string;
  priceCents: number;
  status: string;
  paymentMethod: string;
  endsAt: string | null;
  usesLimit: number;
  used: number;
  clientName: string;
  clientPhone: string;
};

type Service = { id: string; name: string };

function shortDate(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date(iso));
}

function planSummary(plan: Plan, services: Service[]) {
  const included = plan.serviceIds.length === 0
    ? "Todos os serviços"
    : services.filter((service) => plan.serviceIds.includes(service.id)).map((service) => service.name).join(", ");
  const uses = plan.usesLimit === 0 ? "Atendimentos ilimitados" : `${plan.usesLimit} atendimentos`;
  return `${plan.durationDays} dias · ${uses} · ${included}`;
}

export function PlansBoard({
  plans,
  services,
  subscriptions,
}: {
  plans: Plan[];
  services: Service[];
  subscriptions: SubscriptionRow[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function respond(id: string, action: "ACTIVATE" | "CANCEL") {
    setBusy(id);
    const result = await updateSubscriptionAction(id, action);
    setBusy(null);
    setMessage(result.ok ? (action === "ACTIVATE" ? "Plano ativado." : "Assinatura cancelada.") : result.error);
    if (result.ok) router.refresh();
  }

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-4xl">Planos</h1>
          <p className="text-sm text-muted">Crie os planos e confirme o pagamento de quem assinar.</p>
        </div>
        <Button type="button" className="shrink-0" onClick={() => setEditing("new")}>Novo plano</Button>
      </div>

      {message && <p className="text-sm text-blue" role="status">{message}</p>}

      <section className="space-y-2">
        <h2 className="text-2xl">Assinaturas</h2>
        {subscriptions.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Nenhuma assinatura ativa ou aguardando.</p>
        ) : (
          <ul className="space-y-2">
            {subscriptions.map((item) => (
              <li
                key={item.id}
                className={`space-y-2 rounded-xl border-2 bg-surface p-3 ${item.status === "PENDING" ? "border-warning" : "border-success"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-ink">{item.clientName} · {item.planName}</p>
                    <p className="text-sm text-muted">
                      {formatPhone(item.clientPhone)} · {formatBRL(item.priceCents)} · {paymentMethodLabel(item.paymentMethod)}
                    </p>
                    {item.status === "ACTIVE" && (
                      <p className="text-sm text-ink">
                        Até {item.endsAt ? shortDate(item.endsAt) : "-"} ·{" "}
                        {item.usesLimit === 0 ? `${item.used} atendimentos usados` : `${item.used} de ${item.usesLimit} atendimentos usados`}
                      </p>
                    )}
                  </div>
                  <PaymentBadge status={item.status} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.status === "PENDING" && (
                    <Button type="button" variant="success" disabled={busy === item.id} onClick={() => void respond(item.id, "ACTIVATE")}>
                      Confirmar pagamento
                    </Button>
                  )}
                  <Button type="button" variant="ghost" disabled={busy === item.id} onClick={() => void respond(item.id, "CANCEL")}>
                    Cancelar
                  </Button>
                  <Button asChild variant="ghost">
                    <a href={whatsappHref(item.clientPhone, `Olá, ${item.clientName}! Sobre o seu plano ${item.planName}.`)} target="_blank" rel="noreferrer">
                      WhatsApp
                    </a>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-2xl">Planos cadastrados</h2>
        {plans.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Nenhum plano criado ainda.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {plans.map((plan) => (
              <li key={plan.id} className="space-y-2 rounded-xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg text-ink">{plan.name}</p>
                    <p className="text-sm text-muted">{plan.description}</p>
                  </div>
                  <p className="font-display text-3xl text-blue">{formatBRL(plan.priceCents)}</p>
                </div>
                <p className="text-sm text-ink">{planSummary(plan, services)}</p>
                {!plan.active && <p className="text-sm text-danger">Oculto para os clientes</p>}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => setEditing(plan)}>Editar</Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={async () => {
                      const result = await togglePlanAction(plan.id);
                      setMessage(result.ok ? (plan.active ? "Plano ocultado." : "Plano ativado.") : result.error);
                      if (result.ok) router.refresh();
                    }}
                  >
                    {plan.active ? "Ocultar" : "Mostrar"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editing && typeof document !== "undefined" && createPortal(
        <PlanModal
          plan={editing === "new" ? null : editing}
          services={services}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setMessage(text);
            router.refresh();
          }}
        />,
        document.body,
      )}
    </div>
  );
}

function PlanModal({
  plan,
  services,
  onClose,
  onSaved,
}: {
  plan: Plan | null;
  services: Service[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [name, setName] = useState(plan?.name ?? "");
  const [description, setDescription] = useState(plan?.description ?? "");
  const [price, setPrice] = useState(plan ? (plan.priceCents / 100).toFixed(2).replace(".", ",") : "");
  const [durationDays, setDurationDays] = useState(plan?.durationDays ?? 30);
  const [usesLimit, setUsesLimit] = useState(plan?.usesLimit ?? 4);
  const [serviceIds, setServiceIds] = useState<string[]>(plan?.serviceIds ?? []);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true" aria-labelledby="plan-title">
      <form
        className="max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-xl border border-line bg-surface p-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setSaving(true);
          setError("");
          const result = await savePlanAction({ id: plan?.id, name, description, price, durationDays, usesLimit, serviceIds });
          setSaving(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onSaved(plan ? "Plano atualizado." : "Plano criado.");
        }}
      >
        <h2 id="plan-title" className="text-3xl">{plan ? "Editar plano" : "Novo plano"}</h2>
        <div className="space-y-2">
          <Label htmlFor="plan-name">Nome</Label>
          <Input id="plan-name" value={name} onChange={(event) => setName(event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="plan-description">Descrição</Label>
          <Textarea id="plan-description" value={description} onChange={(event) => setDescription(event.target.value)} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="plan-price">Valor</Label>
            <Input id="plan-price" inputMode="decimal" placeholder="120,00" value={price} onChange={(event) => setPrice(event.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="plan-days">Dias de acesso</Label>
            <Input id="plan-days" type="number" min={1} max={366} value={durationDays} onChange={(event) => setDurationDays(Number(event.target.value))} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="plan-uses">Atendimentos incluídos</Label>
          <Input id="plan-uses" type="number" min={0} max={100} value={usesLimit} onChange={(event) => setUsesLimit(Number(event.target.value))} />
          <p className="text-xs text-muted">Use 0 para atendimentos ilimitados dentro do período.</p>
        </div>
        <fieldset className="space-y-1">
          <legend className="text-sm text-muted">Serviços incluídos</legend>
          {services.map((service) => (
            <label key={service.id} className="flex min-h-11 items-center gap-3 text-sm text-ink">
              <input
                type="checkbox"
                checked={serviceIds.includes(service.id)}
                onChange={(event) =>
                  setServiceIds((current) => (event.target.checked ? [...current, service.id] : current.filter((id) => id !== service.id)))
                }
              />
              {service.name}
            </label>
          ))}
          <p className="text-xs text-muted">Sem nenhum marcado, o plano vale para todos os serviços.</p>
        </fieldset>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </div>
      </form>
    </div>
  );
}
