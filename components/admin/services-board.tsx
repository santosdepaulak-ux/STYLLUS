"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "@/components/tenant/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ServiceIcon } from "@/components/ui/service-icon";
import { formatBRL, formatDuration } from "@/lib/money";
import { guessServiceIcon, SERVICE_ICONS } from "@/lib/service-icons";
import { saveServiceAction, toggleServiceAction } from "@/server/actions/services";

export type AdminService = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  durationMin: number;
  active: boolean;
  icon: string;
};

function priceInput(cents: number) {
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function ServicesBoard({ services }: { services: AdminService[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminService | "new" | null>(null);
  const [message, setMessage] = useState("");

  return (
    <div className="space-y-4 animate-rise">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-4xl">Serviços</h1>
          <p className="text-sm text-muted">Cadastre e edite valor, descrição e duração.</p>
        </div>
        <Button type="button" className="shrink-0 whitespace-nowrap" onClick={() => setEditing("new")}>Novo serviço</Button>
      </div>

      {message && <p className="text-sm text-blue" role="status">{message}</p>}

      <ul className="space-y-3">
        {services.map((service) => (
          <li key={service.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <ServiceIcon icon={service.icon} name={service.name} />
              <div className="min-w-0 flex-1">
                <p className="text-lg text-ink">{service.name}</p>
                <p className="text-sm text-muted">{service.description}</p>
                <p className="mt-1 text-sm text-muted">{formatDuration(service.durationMin)}</p>
                {!service.active && <p className="mt-1 text-sm text-danger">Oculto no agendamento</p>}
              </div>
              <p className="font-display text-3xl text-blue">{formatBRL(service.priceCents)}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => setEditing(service)}>Editar</Button>
              <Button
                type="button"
                variant="ghost"
                onClick={async () => {
                  const result = await toggleServiceAction(service.id);
                  setMessage(result.ok ? (service.active ? "Serviço ocultado." : "Serviço ativado.") : result.error);
                  if (result.ok) router.refresh();
                }}
              >
                {service.active ? "Ocultar" : "Ativar"}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {editing && typeof document !== "undefined" && createPortal(
        <ServiceModal
          service={editing === "new" ? null : editing}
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

function ServiceModal({
  service,
  onClose,
  onSaved,
}: {
  service: AdminService | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [name, setName] = useState(service?.name ?? "");
  const [description, setDescription] = useState(service?.description ?? "");
  const [price, setPrice] = useState(service ? priceInput(service.priceCents) : "");
  const [durationMin, setDurationMin] = useState(String(service?.durationMin ?? 60));
  const [icon, setIcon] = useState(service?.icon ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true" aria-labelledby="service-title">
      <form
        className="max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-xl border border-line bg-surface p-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setSaving(true);
          setError("");
          const result = await saveServiceAction({
            id: service?.id,
            name,
            description,
            price,
            durationMin,
            active: service?.active,
            icon,
          });
          setSaving(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onSaved(service ? "Serviço atualizado." : "Serviço criado.");
        }}
      >
        <h2 id="service-title" className="text-3xl">{service ? "Editar serviço" : "Novo serviço"}</h2>
        <div className="space-y-2">
          <Label htmlFor="service-name">Nome</Label>
          <Input id="service-name" value={name} onChange={(event) => setName(event.target.value)} required />
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm text-muted">Ícone</legend>
          <div className="grid grid-cols-5 gap-2">
            {[{ id: "", label: "Automático" }, ...SERVICE_ICONS].map((option) => {
              const selected = icon === option.id;
              return (
                <button
                  key={option.id || "auto"}
                  type="button"
                  aria-pressed={selected}
                  title={option.label}
                  onClick={() => setIcon(option.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[10px] leading-tight text-muted ${selected ? "border-blue bg-blue/10 text-blue" : "border-line"}`}
                >
                  <ServiceIcon icon={option.id || guessServiceIcon(name)} name={name} className="size-11" />
                  <span className="line-clamp-2 text-center">{option.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted">No automático, o ícone segue o nome do serviço.</p>
        </fieldset>
        <div className="space-y-2">
          <Label htmlFor="service-description">Descrição</Label>
          <Textarea id="service-description" value={description} onChange={(event) => setDescription(event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="service-price">Valor</Label>
          <Input id="service-price" inputMode="decimal" placeholder="35,00" value={price} onChange={(event) => setPrice(event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="service-duration">Duração em minutos</Label>
          <Input id="service-duration" inputMode="numeric" value={durationMin} onChange={(event) => setDurationMin(event.target.value.replace(/\D/g, "").slice(0, 3))} required />
        </div>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </div>
      </form>
    </div>
  );
}
