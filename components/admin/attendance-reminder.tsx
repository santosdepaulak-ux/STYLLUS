"use client";
import { shopFetch } from "@/components/tenant/navigation";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "@/components/tenant/navigation";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMinutes, formatShortDate } from "@/lib/datetime";
import { adminUpdateStatusAction } from "@/server/actions/appointments";

type Item = {
  id: string;
  dateISO: string;
  startMin: number;
  clientName: string;
  serviceName: string;
};

const PREVIEW = 3;
export const ATTENDANCE_CHANGED_EVENT = "styllus:attendance-changed";

export function AttendanceReminder() {
  const router = useRouter();
  const pathname = usePathname();
  const [items, setItems] = useState<Item[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const response = await shopFetch("/api/admin/atendimentos", { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json() as { items: Item[] };
    setItems(data.items);
  }, []);

  useEffect(() => {
    void load();
  }, [load, pathname]);

  useEffect(() => {
    const timer = window.setInterval(() => void load(), 60000);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    window.addEventListener(ATTENDANCE_CHANGED_EVENT, onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(ATTENDANCE_CHANGED_EVENT, onFocus);
    };
  }, [load]);

  if (items.length === 0) return null;

  async function mark(id: string, status: "DONE" | "NO_SHOW") {
    setBusyId(id);
    setError("");
    const result = await adminUpdateStatusAction(id, status);
    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setItems((current) => current.filter((item) => item.id !== id));
    router.refresh();
  }

  const visible = expanded ? items : items.slice(0, PREVIEW);

  return (
    <section
      className="mb-4 rounded-xl border-2 border-warning bg-warning/10 p-4"
      role="alert"
      aria-label="Atendimentos sem situação"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
        <div>
          <h2 className="text-xl">
            {items.length === 1 ? "1 atendimento sem situação" : `${items.length} atendimentos sem situação`}
          </h2>
          <p className="text-sm text-muted">
            Marque PAGO ou FALTA. PAGO vale 1 ponto no cartão fidelidade. Este aviso fica aqui até tudo estar marcado.
          </p>
        </div>
      </div>
      <ul className="mt-3 space-y-2">
        {visible.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface p-3">
            <span className="text-sm">
              <strong>{item.clientName}</strong> · {item.serviceName}
              <span className="block text-muted">{formatShortDate(item.dateISO)} às {formatMinutes(item.startMin)}</span>
            </span>
            <span className="flex gap-2">
              <Button type="button" variant="success" disabled={busyId === item.id} onClick={() => void mark(item.id, "DONE")}>
                PAGO
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-red text-red"
                disabled={busyId === item.id}
                onClick={() => void mark(item.id, "NO_SHOW")}
              >
                FALTA
              </Button>
            </span>
          </li>
        ))}
      </ul>
      {items.length > PREVIEW && (
        <button type="button" className="mt-2 min-h-11 text-sm text-blue" onClick={() => setExpanded((value) => !value)}>
          {expanded ? "Mostrar menos" : `Ver todos (${items.length})`}
        </button>
      )}
      {error && <p className="mt-2 text-sm text-red" role="alert">{error}</p>}
    </section>
  );
}
