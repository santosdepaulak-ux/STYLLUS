"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMinutes, formatShortDate } from "@/lib/datetime";
import { formatBRL } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import {
  adminAcceptAppointmentAction,
  cancelAppointmentAction,
  toggleBlockSlotAction,
} from "@/server/actions/appointments";
import { markDayOffAction, removeDayOffAction } from "@/server/actions/schedule";

type RequestItem = {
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

export function AdminDesk({
  requests,
  appointments,
  daysOff,
  blockedSlots,
}: {
  requests: RequestItem[];
  appointments: RequestItem[];
  daysOff: string[];
  blockedSlots: { dateISO: string; startMin: number }[];
}) {
  const router = useRouter();
  const [dayOff, setDayOff] = useState("");
  const [blockDate, setBlockDate] = useState("");
  const [blockTime, setBlockTime] = useState(480);
  const [message, setMessage] = useState("");

  async function run(action: Promise<{ ok: true } | { ok: false; error: string }>, success: string) {
    const result = await action;
    setMessage(result.ok ? success : result.error);
    if (result.ok) router.refresh();
  }

  return (
    <div className="space-y-5">
      <section className="space-y-3 rounded-xl border border-gold/40 bg-surface p-4">
        <h2 className="text-3xl">Pedidos</h2>
        <p className="text-sm text-muted">O horário só é confirmado depois que você aceitar.</p>
        {requests.length === 0 ? (
          <p className="text-sm text-muted">Nenhum pedido aguardando.</p>
        ) : (
          requests.map((item) => (
            <article key={item.id} className="rounded-xl border border-line bg-bg p-3">
              <p className="font-medium">{item.clientName}</p>
              <p className="text-sm text-muted">{formatPhone(item.clientPhone)}</p>
              <p className="text-sm">
                {formatShortDate(item.dateISO)} · {formatMinutes(item.startMin)} · {item.serviceName} · {formatBRL(item.priceCents)}
              </p>
              {item.note && <p className="text-sm text-muted">{item.note}</p>}
              <div className="mt-3 flex gap-2">
                <Button type="button" onClick={() => void run(adminAcceptAppointmentAction(item.id), "Pedido aceito.")}>
                  Aceitar
                </Button>
                <Button type="button" variant="danger" onClick={() => void run(cancelAppointmentAction(item.id), "Pedido recusado.")}>
                  Recusar
                </Button>
              </div>
            </article>
          ))
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-3xl">Folgas</h2>
        <div className="flex flex-wrap gap-2">
          <Input type="date" value={dayOff} onChange={(event) => setDayOff(event.target.value)} aria-label="Dia de folga" />
          <Button type="button" onClick={() => void run(markDayOffAction(dayOff), "Folga marcada.")}>
            Marcar folga
          </Button>
        </div>
        {daysOff.length === 0 ? (
          <p className="text-sm text-muted">Nenhuma folga marcada.</p>
        ) : (
          <ul className="space-y-2">
            {daysOff.map((dateISO) => (
              <li key={dateISO} className="flex items-center justify-between rounded-xl border border-line px-3 py-2">
                <span>{formatShortDate(dateISO)}</span>
                <Button type="button" variant="ghost" onClick={() => void run(removeDayOffAction(dateISO), "Folga removida.")}>
                  Remover
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-3xl">Horários sem atendimento</h2>
        <div className="flex flex-wrap gap-2">
          <Input type="date" value={blockDate} onChange={(event) => setBlockDate(event.target.value)} aria-label="Dia do horário bloqueado" />
          <select
            className="min-h-11 rounded-xl border border-line bg-bg px-3"
            value={blockTime}
            onChange={(event) => setBlockTime(Number(event.target.value))}
            aria-label="Horário sem atendimento"
          >
            {Array.from({ length: 13 }, (_, index) => 480 + index * 60).map((slot) => (
              <option key={slot} value={slot}>{formatMinutes(slot)}</option>
            ))}
          </select>
          <Button
            type="button"
            variant="outline"
            onClick={() => void run(toggleBlockSlotAction(blockDate, blockTime), "Horário atualizado.")}
          >
            Bloquear horário
          </Button>
        </div>
        {blockedSlots.length === 0 ? (
          <p className="text-sm text-muted">Nenhum horário bloqueado.</p>
        ) : (
          <ul className="space-y-2">
            {blockedSlots.map((slot) => (
              <li key={`${slot.dateISO}-${slot.startMin}`} className="flex items-center justify-between rounded-xl border border-line px-3 py-2">
                <span>{formatShortDate(slot.dateISO)} · {formatMinutes(slot.startMin)}</span>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => void run(toggleBlockSlotAction(slot.dateISO, slot.startMin), "Horário liberado.")}
                >
                  Liberar
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-3xl">Horários marcados</h2>
        {appointments.length === 0 ? (
          <p className="text-sm text-muted">Nenhum horário confirmado.</p>
        ) : (
          appointments.map((item) => (
            <article key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg p-3">
              <div>
                <p>{item.clientName}</p>
                <p className="text-sm text-muted">
                  {formatShortDate(item.dateISO)} · {formatMinutes(item.startMin)} · {item.serviceName}
                </p>
              </div>
              <Button type="button" variant="danger" onClick={() => void run(cancelAppointmentAction(item.id), "Horário cancelado.")}>
                Desmarcar
              </Button>
            </article>
          ))
        )}
      </section>

      {message && <p className="text-sm text-gold-light" role="status">{message}</p>}
    </div>
  );
}
