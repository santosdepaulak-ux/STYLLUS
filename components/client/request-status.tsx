import { formatLongDate, formatMinutes } from "@/lib/datetime";
import type { RequestStatus } from "@/lib/request-status";

const tones = {
  accepted: "border-success/40 bg-success/10 text-success",
  waiting: "border-warning/40 bg-warning/10 text-warning",
  refused: "border-red/40 bg-red/10 text-red",
} as const;

export function RequestStatusBanner({ status }: { status: RequestStatus }) {
  return (
    <section className={`rounded-xl border p-4 ${tones[status.tone]}`} aria-live="polite">
      <p className="text-xs tracking-[0.2em]">Situação do pedido</p>
      <p className="mt-1 font-display text-4xl">{status.label}</p>
      <p className="mt-2 text-sm text-ink">{formatLongDate(status.dateISO)}</p>
      <p className="text-sm text-ink">{formatMinutes(status.startMin)} · {status.serviceName}</p>
      {status.reason && (
        <p className="mt-2 text-sm text-ink">Motivo: {status.reason}</p>
      )}
    </section>
  );
}
