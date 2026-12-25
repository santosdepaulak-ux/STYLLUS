"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { formatMinutes, formatShortDate } from "@/lib/datetime";
import { formatBRL } from "@/lib/money";
import { formatPhone, telHref, whatsappHref } from "@/lib/phone";
import { foldText } from "@/lib/search";
import { adminAcceptAppointmentAction, cancelAppointmentAction } from "@/server/actions/appointments";

export type RequestItem = {
  id: string;
  dateISO: string;
  startMin: number;
  clientName: string;
  clientPhone: string;
  serviceName: string;
  priceCents: number;
  note: string | null;
  status: "PENDING" | "SCHEDULED";
};

export function RequestsBoard({
  requests,
  appointments,
}: {
  requests: RequestItem[];
  appointments: RequestItem[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [pendingCancel, setPendingCancel] = useState<RequestItem | null>(null);

  const needle = foldText(query);

  const filteredRequests = useMemo(
    () => requests.filter((item) => matches(item, needle)),
    [requests, needle],
  );
  const filteredAppointments = useMemo(
    () => appointments.filter((item) => matches(item, needle)),
    [appointments, needle],
  );

  async function run(action: Promise<{ ok: true } | { ok: false; error: string }>, success: string) {
    const result = await action;
    setMessage(result.ok ? success : result.error);
    if (result.ok) router.refresh();
  }

  return (
    <div className="space-y-5 animate-rise">
      <div>
        <h1 className="text-4xl">Pedidos</h1>
        <p className="text-sm text-muted">Aceite as solicitações dos clientes e cancele horários já marcados.</p>
      </div>

      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar por nome ou telefone"
        aria-label="Buscar pedido ou horário"
      />

      {message && <p className="text-sm text-blue" role="status">{message}</p>}

      <section className="space-y-3 rounded-xl border border-blue/30 bg-surface p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-3xl">Solicitações</h2>
          <span className="rounded-full bg-blue/10 px-2 py-0.5 text-xs text-blue">{filteredRequests.length}</span>
        </div>
        <p className="text-sm text-muted">O horário só é confirmado depois que você aceitar.</p>
        {filteredRequests.length === 0 ? (
          <p className="text-sm text-muted">Nenhum pedido aguardando.</p>
        ) : (
          filteredRequests.map((item) => (
            <article key={item.id} className="rounded-xl border border-line bg-surface-2 p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{item.clientName}</p>
                  <p className="text-sm text-muted">{formatPhone(item.clientPhone)}</p>
                </div>
                <StatusBadge status="PENDING" />
              </div>
              <p className="mt-2 text-sm">
                {formatShortDate(item.dateISO)} · {formatMinutes(item.startMin)} · {item.serviceName} · {formatBRL(item.priceCents)}
              </p>
              {item.note && <p className="text-sm text-muted">{item.note}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" onClick={() => void run(adminAcceptAppointmentAction(item.id), "Pedido aceito.")}>
                  Aceitar
                </Button>
                <Button type="button" variant="danger" onClick={() => void run(cancelAppointmentAction(item.id), "Pedido recusado.")}>
                  Recusar
                </Button>
                <Button asChild variant="outline">
                  <a href={telHref(item.clientPhone)}>Ligar</a>
                </Button>
              </div>
            </article>
          ))
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-red/30 bg-surface p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-3xl">Horários marcados</h2>
          <span className="rounded-full bg-red/10 px-2 py-0.5 text-xs text-red">{filteredAppointments.length}</span>
        </div>
        <p className="text-sm text-muted">Cancele um horário confirmado para liberar a vaga.</p>
        {filteredAppointments.length === 0 ? (
          <p className="text-sm text-muted">Nenhum horário confirmado.</p>
        ) : (
          filteredAppointments.map((item) => (
            <article key={item.id} className="flex flex-col gap-3 rounded-xl border border-line bg-surface-2 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">{item.clientName}</p>
                <p className="text-sm text-muted">{formatPhone(item.clientPhone)}</p>
                <p className="text-sm">
                  {formatShortDate(item.dateISO)} · {formatMinutes(item.startMin)} · {item.serviceName}
                </p>
                {item.note && <p className="text-sm text-muted">{item.note}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <a href={whatsappHref(item.clientPhone, `Olá, ${item.clientName}. Sobre o horário de ${formatShortDate(item.dateISO)} às ${formatMinutes(item.startMin)}.`)}>
                    WhatsApp
                  </a>
                </Button>
                <Button type="button" variant="danger" onClick={() => setPendingCancel(item)}>
                  Cancelar horário
                </Button>
              </div>
            </article>
          ))
        )}
      </section>

      {pendingCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true" aria-labelledby="admin-cancel-title">
          <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-5">
            <h2 id="admin-cancel-title" className="text-3xl">Cancelar horário?</h2>
            <p className="mt-2 text-sm text-muted">
              {pendingCancel.clientName} · {formatShortDate(pendingCancel.dateISO)} às {formatMinutes(pendingCancel.startMin)}. A vaga volta a ficar livre.
            </p>
            <div className="mt-4 flex gap-2">
              <Button type="button" variant="outline" onClick={() => setPendingCancel(null)}>Voltar</Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  const id = pendingCancel.id;
                  setPendingCancel(null);
                  void run(cancelAppointmentAction(id), "Horário cancelado.");
                }}
              >
                Confirmar cancelamento
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function matches(item: RequestItem, needle: string) {
  if (!needle) return true;
  return foldText(`${item.clientName} ${item.clientPhone} ${item.serviceName} ${item.note ?? ""}`).includes(needle);
}
