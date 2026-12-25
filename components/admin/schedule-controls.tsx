"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMinutes, formatShortDate } from "@/lib/datetime";
import { toggleBlockSlotAction } from "@/server/actions/appointments";
import { markDayOffAction, removeDayOffAction } from "@/server/actions/schedule";

export function ScheduleControls({
  daysOff,
  blockedSlots,
}: {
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
    <div className="mt-6 space-y-4">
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
            className="min-h-11 rounded-xl border border-line bg-surface px-3"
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

      {message && <p className="text-sm text-blue" role="status">{message}</p>}
    </div>
  );
}
