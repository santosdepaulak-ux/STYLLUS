"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "@/components/tenant/navigation";
import { Button } from "@/components/ui/button";
import { formatMinutes, formatShortDate } from "@/lib/datetime";
import { formatBRL } from "@/lib/money";
import { formatPhone, whatsappHref } from "@/lib/phone";
import { adminAcceptAppointmentAction, cancelAppointmentAction } from "@/server/actions/appointments";

type RequestItem = {
  id: string;
  dateISO: string;
  startMin: number;
  clientName: string;
  clientPhone: string;
  serviceName: string;
  priceCents: number;
  note: string | null;
};

export function RequestsBoard({ requests }: { requests: RequestItem[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [refusing, setRefusing] = useState<RequestItem | null>(null);
  const [reason, setReason] = useState("");
  const [refuseError, setRefuseError] = useState("");
  const [refusingBusy, setRefusingBusy] = useState(false);

  async function run(action: Promise<{ ok: true } | { ok: false; error: string }>, success: string) {
    const result = await action;
    setMessage(result.ok ? success : result.error);
    if (result.ok) router.refresh();
  }

  return (
    <div className="space-y-4 animate-rise">
      <div>
        <h1 className="text-4xl">Pedidos</h1>
        <p className="text-sm text-muted">Aceite para confirmar o horário.</p>
      </div>

      {requests.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Nenhum pedido aguardando.</p>
      ) : (
        <ul className="space-y-3">
          {requests.map((item) => (
            <li key={item.id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{item.clientName}</p>
                  <p className="text-sm text-muted">{formatPhone(item.clientPhone)}</p>
                </div>
                <p className="text-sm text-blue">{formatBRL(item.priceCents)}</p>
              </div>
              <p className="mt-2 text-sm">
                {formatShortDate(item.dateISO)} · {formatMinutes(item.startMin)} · {item.serviceName}
              </p>
              {item.note && <p className="mt-1 text-sm text-muted">{item.note}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" onClick={() => void run(adminAcceptAppointmentAction(item.id), "Pedido aceito.")}>
                  Aceitar
                </Button>
                <Button type="button" variant="danger" onClick={() => { setReason(""); setRefuseError(""); setRefusing(item); }}>
                  Recusar
                </Button>
                <Button asChild variant="ghost">
                  <a
                    href={whatsappHref(
                      item.clientPhone,
                      `Olá, ${item.clientName}. Sobre o horário de ${formatShortDate(item.dateISO)} às ${formatMinutes(item.startMin)}.`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp
                  </a>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {message && <p className="text-sm text-blue" role="status">{message}</p>}

      {refusing && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true" aria-labelledby="refuse-title">
          <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-5">
            <h2 id="refuse-title" className="text-3xl">Recusar pedido?</h2>
            <p className="mt-2 text-sm text-ink">
              Escreva o motivo. {refusing.clientName} vai ver essa mensagem ao entrar no sistema.
            </p>
            <label className="mt-3 block text-sm text-muted" htmlFor="refuse-reason">Motivo do cancelamento</label>
            <textarea
              id="refuse-reason"
              className="mt-1 min-h-24 w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink"
              maxLength={240}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Escreva o motivo para o cliente"
            />
            {refuseError && <p className="mt-2 text-sm text-red" role="alert">{refuseError}</p>}
            <div className="mt-4 flex gap-2">
              <Button type="button" variant="outline" disabled={refusingBusy} onClick={() => setRefusing(null)}>Voltar</Button>
              <Button
                type="button"
                variant="danger"
                disabled={refusingBusy || reason.trim().length < 3}
                onClick={async () => {
                  setRefusingBusy(true);
                  setRefuseError("");
                  const result = await cancelAppointmentAction(refusing.id, reason);
                  setRefusingBusy(false);
                  if (!result.ok) {
                    setRefuseError(result.error);
                    return;
                  }
                  setMessage("Pedido recusado.");
                  setRefusing(null);
                  router.refresh();
                }}
              >
                Confirmar
              </Button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
