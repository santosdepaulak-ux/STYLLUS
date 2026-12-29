"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "@/components/tenant/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMinutes, formatShortDate } from "@/lib/datetime";
import { dismissCancelNoticeAction } from "@/server/actions/appointments";

export function CancelNotice({
  appointmentId,
  dateISO,
  startMin,
  reason,
}: {
  appointmentId: string;
  dateISO: string;
  startMin: number;
  reason: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function close(goBook: boolean) {
    if (busy) return;
    setBusy(true);
    setError("");
    const result = await dismissCancelNoticeAction(appointmentId);
    if (!result.ok) {
      setBusy(false);
      setError(result.error);
      return;
    }
    setOpen(false);
    if (goBook) router.push("/agendar");
    else router.refresh();
  }

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true" aria-labelledby="client-cancel-title">
      <div className="relative w-full max-w-sm rounded-xl border border-line bg-surface p-5">
        <button
          type="button"
          className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-2"
          aria-label="Fechar"
          disabled={busy}
          onClick={() => void close(false)}
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
        <h2 id="client-cancel-title" className="pr-8 text-3xl">Agendamento cancelado</h2>
        <p className="mt-2 text-sm text-ink">
          Seu agendamento de {formatShortDate(dateISO)} às {formatMinutes(startMin)} foi cancelado.
        </p>
        <p className="mt-3 text-sm text-muted">Motivo</p>
        <p className="text-sm text-ink">{reason}</p>
        {error && <p className="mt-3 text-sm text-red" role="alert">{error}</p>}
        <Button type="button" className="mt-4 w-full" disabled={busy} onClick={() => void close(true)}>
          Remarcar
        </Button>
      </div>
    </div>,
    document.body,
  );
}
