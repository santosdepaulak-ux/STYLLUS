"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
};

const MODES: { id: SystemMode; title: string; text: string }[] = [
  { id: "COMPLEX", title: "Completo", text: "Mantém o sistema como está hoje, com serviços, catálogo, perfil e pedidos." },
  { id: "SIMPLE", title: "Simplificado", text: "O cliente fica só com a agenda. A escolha do serviço e a aprovação continuam. Catálogo e perfil ficam ocultos." },
  { id: "CUSTOM", title: "Personalizado", text: "Você escolhe o que fica ligado e o que fica desligado." },
];

const CUSTOM_OPTIONS: { key: keyof Omit<SettingsState, "systemMode" | "featureShop" | "pixKey">; label: string }[] = [
  { key: "featureServices", label: "Escolha de serviço no agendamento" },
  { key: "featureCatalog", label: "Catálogo de cortes" },
  { key: "featureProfile", label: "Perfil do cliente" },
  { key: "featureRequests", label: "Pedido precisa da aprovação do admin" },
];

export function SettingsBoard({ initial }: { initial: SettingsState }) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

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
              onClick={() => setState((current) => ({ ...current, systemMode: mode.id }))}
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
        <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
          <h2 className="text-2xl">O que fica ligado</h2>
          {CUSTOM_OPTIONS.map((option) => (
            <label key={option.key} className="flex min-h-11 items-center gap-3 text-sm text-ink">
              <input
                type="checkbox"
                checked={state[option.key]}
                onChange={(event) => setState((current) => ({ ...current, [option.key]: event.target.checked }))}
              />
              {option.label}
            </label>
          ))}
        </section>
      )}

      <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-2xl">Loja</h2>
        <label className="flex min-h-11 items-center gap-3 text-sm text-ink">
          <input
            type="checkbox"
            checked={state.featureShop}
            onChange={(event) => setState((current) => ({ ...current, featureShop: event.target.checked }))}
          />
          Mostrar a aba Loja para os clientes
        </label>
        <p className="text-sm text-muted">Com a loja ligada, o menu ganha a aba Loja e você cadastra os produtos.</p>
        <div className="space-y-2">
          <Label htmlFor="pix-key">Chave Pix</Label>
          <Input
            id="pix-key"
            value={state.pixKey}
            onChange={(event) => setState((current) => ({ ...current, pixKey: event.target.value }))}
            placeholder="CPF, telefone, e-mail ou chave aleatória"
            maxLength={140}
          />
          <p className="text-sm text-muted">Essa chave aparece para o cliente quando ele escolhe pagar com Pix.</p>
        </div>
      </section>

      {message && <p className="text-sm text-blue" role="status">{message}</p>}

      <Button
        type="button"
        disabled={saving}
        onClick={async () => {
          setSaving(true);
          const result = await saveSystemSettingsAction(state);
          setSaving(false);
          setMessage(result.ok ? "Configurações salvas." : result.error);
          if (result.ok) router.refresh();
        }}
      >
        {saving ? "Salvando..." : "Salvar configurações"}
      </Button>
    </div>
  );
}
