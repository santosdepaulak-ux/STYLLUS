"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
                <p className="text-sm text-gold-light">{formatBRL(item.priceCents)}</p>
              </div>
              <p className="mt-2 text-sm">
                {formatShortDate(item.dateISO)} · {formatMinutes(item.startMin)} · {item.serviceName}
              </p>
              {item.note && <p className="mt-1 text-sm text-muted">{item.note}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" onClick={() => void run(adminAcceptAppointmentAction(item.id), "Pedido aceito.")}>
                  Aceitar
                </Button>
                <Button type="button" variant="danger" onClick={() => void run(cancelAppointmentAction(item.id), "Pedido recusado.")}>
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

      {message && <p className="text-sm text-gold-light" role="status">{message}</p>}
    </div>
  );
}
