"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { maskPhoneInput } from "@/lib/phone";
import { saveSystemSettingsAction } from "@/server/actions/settings";
import type { SystemMode } from "@/lib/features";

type SettingsState = {
  systemMode: SystemMode;
  featureServices: boolean;
  featureCatalog: boolean;
  featureProfile: boolean;
  featureRequests: boolean;
  featureShop: boolean;
  pixKey: string;
  shopWhatsapp: string;
  openMin: number;
  closeMin: number;
  closedWeekdays: number[];
  cancelCutoffHours: number;
  remindersEnabled: boolean;
  loyaltyEnabled: boolean;
  loyaltyGoal: number;
  loyaltyReward: string;
  loyaltyServiceIds: string[];
  loyaltyExpiryDays: number;
  loyaltyCountPlan: boolean;
  plansEnabled: boolean;
};

type BooleanKey = {
  [K in keyof SettingsState]: SettingsState[K] extends boolean ? K : never;
}[keyof SettingsState];

const MODES: { id: SystemMode; title: string; text: string }[] = [
  { id: "COMPLEX", title: "Completo", text: "Mantém o sistema como está hoje, com serviços, catálogo, perfil e pedidos." },
  { id: "SIMPLE", title: "Simplificado", text: "O cliente fica só com a agenda. A escolha do serviço e a aprovação continuam. Catálogo e perfil ficam ocultos." },
  { id: "CUSTOM", title: "Personalizado", text: "Você escolhe o que fica ligado e o que fica desligado." },
];

const CUSTOM_OPTIONS: { key: BooleanKey; label: string }[] = [
  { key: "featureServices", label: "Escolha de serviço no agendamento" },
  { key: "featureCatalog", label: "Catálogo de cortes" },
  { key: "featureProfile", label: "Perfil do cliente" },
  { key: "featureRequests", label: "Pedido precisa da aprovação do admin" },
];

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function toTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

function fromTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  );
}

export function SettingsBoard({
  initial,
  services,
}: {
  initial: SettingsState;
  services: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function set<K extends keyof SettingsState>(key: K, value: SettingsState[K]) {
    setState((current) => ({ ...current, [key]: value }));
  }

  function toggle(field: BooleanKey, label: string) {
    return (
      <label key={field} className="flex min-h-11 items-center gap-3 text-sm text-ink">
        <input type="checkbox" checked={state[field]} onChange={(event) => set(field, event.target.checked)} />
        {label}
      </label>
    );
  }

  return (
    <div className="space-y-5 animate-rise">
      <div>
        <h1 className="text-4xl">Configurações</h1>
        <p className="text-sm text-muted">Escolha como o sistema funciona para os clientes.</p>
      </div>

      <div className="grid gap-3">
        {MODES.map((mode) => {
          const selected = state.systemMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => set("systemMode", mode.id)}
              className={`rounded-xl border p-4 text-left ${selected ? "border-blue bg-blue/10" : "border-line bg-surface"}`}
              aria-pressed={selected}
            >
              <p className="text-lg text-ink">{mode.title}{selected ? " · selecionado" : ""}</p>
              <p className="text-sm text-muted">{mode.text}</p>
            </button>
          );
        })}
      </div>

      {state.systemMode === "CUSTOM" && (
        <Section title="O que fica ligado">
          {CUSTOM_OPTIONS.map((option) => (
            toggle(option.key, option.label)
          ))}
        </Section>
      )}

      <Section title="Horário de funcionamento">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="open-time">Abre às</Label>
            <Input id="open-time" type="time" step={1800} value={toTime(state.openMin)} onChange={(event) => set("openMin", fromTime(event.target.value))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="close-time">Fecha às</Label>
            <Input id="close-time" type="time" step={1800} value={toTime(state.closeMin)} onChange={(event) => set("closeMin", fromTime(event.target.value))} />
          </div>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm text-muted">Dias em que a barbearia fica fechada</legend>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((label, day) => {
              const closed = state.closedWeekdays.includes(day);
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={closed}
                  onClick={() =>
                    set("closedWeekdays", closed ? state.closedWeekdays.filter((item) => item !== day) : [...state.closedWeekdays, day])
                  }
                  className={`min-h-11 min-w-14 rounded-xl border px-3 text-sm ${closed ? "border-red bg-red/10 text-red" : "border-line bg-surface text-ink"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted">Dias marcados em vermelho ficam fechados na agenda.</p>
        </fieldset>
        <div className="space-y-2">
          <Label htmlFor="cancel-cutoff">Cliente pode cancelar ou reagendar até quantas horas antes</Label>
          <Input
            id="cancel-cutoff"
            type="number"
            min={0}
            max={168}
            value={state.cancelCutoffHours}
            onChange={(event) => set("cancelCutoffHours", Number(event.target.value))}
          />
        </div>
      </Section>

      <Section title="Pagamentos e contato">
        <div className="space-y-2">
          <Label htmlFor="shop-whatsapp">WhatsApp da barbearia</Label>
          <Input
            id="shop-whatsapp"
            inputMode="tel"
            value={state.shopWhatsapp}
            onChange={(event) => set("shopWhatsapp", maskPhoneInput(event.target.value))}
            placeholder="(44) 99999-9999"
          />
          <p className="text-sm text-muted">Compras, planos e avisos de pagamento abrem conversa com esse número.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="pix-key">Chave Pix</Label>
          <Input
            id="pix-key"
            value={state.pixKey}
            onChange={(event) => set("pixKey", event.target.value)}
            placeholder="CPF, telefone, e-mail ou chave aleatória"
            maxLength={140}
          />
          <p className="text-sm text-muted">Essa chave aparece para o cliente quando ele escolhe pagar com Pix.</p>
        </div>
      </Section>

      <Section title="Loja">
        {toggle("featureShop", "Mostrar a aba Loja para os clientes")}
        <p className="text-sm text-muted">Com a loja ligada, o menu ganha a aba Loja e você cadastra os produtos.</p>
      </Section>

      <Section title="Lembretes">
        {toggle("remindersEnabled", "Lembrar o cliente do horário")}
        <p className="text-sm text-muted">O cliente recebe um aviso no dia anterior e 2 horas antes de cada horário aceito.</p>
      </Section>

      <Section title="Cartão fidelidade">
        {toggle("loyaltyEnabled", "Ativar cartão fidelidade")}
        {state.loyaltyEnabled && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="loyalty-goal">Atendimentos para ganhar o prêmio</Label>
                <Input id="loyalty-goal" type="number" min={1} max={100} value={state.loyaltyGoal} onChange={(event) => set("loyaltyGoal", Number(event.target.value))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="loyalty-reward">Prêmio</Label>
                <Input id="loyalty-reward" value={state.loyaltyReward} maxLength={80} onChange={(event) => set("loyaltyReward", event.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="loyalty-expiry">Validade de cada carimbo, em dias</Label>
              <Input id="loyalty-expiry" type="number" min={0} max={3650} value={state.loyaltyExpiryDays} onChange={(event) => set("loyaltyExpiryDays", Number(event.target.value))} />
              <p className="text-xs text-muted">Use 0 para os carimbos nunca vencerem.</p>
            </div>
            <fieldset className="space-y-1">
              <legend className="text-sm text-muted">Serviços que contam carimbo</legend>
              {services.map((service) => (
                <label key={service.id} className="flex min-h-11 items-center gap-3 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={state.loyaltyServiceIds.includes(service.id)}
                    onChange={(event) =>
                      set(
                        "loyaltyServiceIds",
                        event.target.checked
                          ? [...state.loyaltyServiceIds, service.id]
                          : state.loyaltyServiceIds.filter((id) => id !== service.id),
                      )
                    }
                  />
                  {service.name}
                </label>
              ))}
              <p className="text-xs text-muted">Sem nenhum marcado, todos os serviços contam.</p>
            </fieldset>
            {toggle("loyaltyCountPlan", "Atendimentos pagos pelo plano mensal também contam")}
          </div>
        )}
      </Section>

      <Section title="Plano mensal">
        {toggle("plansEnabled", "Ativar planos para os clientes")}
        <p className="text-sm text-muted">
          Com os planos ligados, o menu ganha a aba Planos. Lá você cria cada plano com valor, dias de acesso, número de atendimentos e serviços incluídos.
        </p>
        {initial.plansEnabled && (
          <Button asChild variant="outline">
            <Link href="/admin/planos">Gerenciar planos</Link>
          </Button>
        )}
      </Section>

      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      {message && <p className="text-sm text-blue" role="status">{message}</p>}

      <Button
        type="button"
        disabled={saving}
        onClick={async () => {
          setSaving(true);
          setError("");
          setMessage("");
          const result = await saveSystemSettingsAction(state);
          setSaving(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          setMessage("Configurações salvas.");
          router.refresh();
        }}
      >
        {saving ? "Salvando..." : "Salvar configurações"}
      </Button>
    </div>
  );
}
