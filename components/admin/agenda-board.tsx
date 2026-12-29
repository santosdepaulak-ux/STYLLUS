"use client";
import { useShop } from "@/components/tenant/shop-context";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "@/components/tenant/navigation";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { formatMinutes, formatShortDate, todayISO, addDaysISO } from "@/lib/datetime";
import { appointmentPrice, formatBRL } from "@/lib/money";
import { formatPhone, telHref, whatsappHref } from "@/lib/phone";
import { adminSlotState, SLOT_BORDER, SLOT_LABEL } from "@/lib/slot-state";
import { canMarkAttendance } from "@/lib/attendance";
import { ATTENDANCE_CHANGED_EVENT } from "@/components/admin/attendance-reminder";
import {
  adminAcceptAppointmentAction,
  adminCreateAppointmentAction,
  adminRescheduleAction,
  adminUpdateStatusAction,
  toggleBlockSlotAction,
} from "@/server/actions/appointments";
import { markDayOffAction, removeDayOffAction } from "@/server/actions/schedule";
import type { AppointmentStatus } from "@prisma/client";

type Row = {
  startMin: number;
  blocked: boolean;
  appointment: {
    id: string;
    status: AppointmentStatus;
    note: string | null;
    priceCents: number;
    fromPlan?: boolean;
    createdAt: string;
    dateISO: string;
    startMin: number;
    clientName: string;
    clientPhone: string;
    serviceName: string;
  } | null;
};

type ServiceOption = { id: string; name: string; priceCents: number };
type ClientOption = { id: string; name: string; phone: string };

export function AgendaBoard({
  dateISO,
  rows,
  kpis,
  services,
  clients,
  week,
  dayOff,
  daysOff,
}: {
  dateISO: string;
  rows: Row[];
  kpis: { scheduled: number; done: number; expectedCents: number; realizedCents: number };
  services: ServiceOption[];
  clients: ClientOption[];
  week: { dateISO: string; rows: Row[]; dayOff: boolean }[];
  dayOff: boolean;
  daysOff: string[];
}) {
  const router = useRouter();
  const { name: shopName } = useShop();
  const [view, setView] = useState<"lista" | "semana">("lista");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Row | null>(null);
  const [creating, setCreating] = useState(false);
  const [canceling, setCanceling] = useState<NonNullable<Row["appointment"]> | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);
  const [message, setMessage] = useState("");

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (statusFilter === "livre" && (row.appointment || row.blocked)) return false;
      if (statusFilter !== "todos" && statusFilter !== "livre" && row.appointment?.status !== statusFilter) return false;
      if (!query.trim()) return true;
      const hay = `${row.appointment?.clientName ?? ""} ${row.appointment?.clientPhone ?? ""}`.toLowerCase();
      return hay.includes(query.toLowerCase()) || formatPhone(row.appointment?.clientPhone ?? "").includes(query);
    });
  }, [rows, statusFilter, query]);

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      { accessorKey: "startMin", header: "Horário", cell: ({ row }) => formatMinutes(row.original.startMin) },
      {
        id: "cliente",
        header: "Cliente",
        cell: ({ row }) => row.original.appointment?.clientName ?? (row.original.blocked ? "Bloqueado" : "Livre"),
      },
    ],
    [],
  );

  const table = useReactTable({
    data: filtered,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  function go(next: string) {
    router.push(`/admin/agenda?data=${next}`);
  }

  return (
    <div className="space-y-5 animate-rise">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">Agenda</h1>
        <Button type="button" onClick={() => setCreating(true)}>Novo agendamento</Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" aria-label="Dia anterior" onClick={() => go(addDaysISO(dateISO, -1))}>‹</Button>
        <Button type="button" variant="outline" onClick={() => go(todayISO())}>
          {dateISO < todayISO() ? "Passado" : dateISO > todayISO() ? "Futuro" : "Hoje"}
        </Button>
        <Button type="button" variant="outline" aria-label="Próximo dia" onClick={() => go(addDaysISO(dateISO, 1))}>›</Button>
        <Input type="date" value={dateISO} onChange={(event) => go(event.target.value)} className="max-w-44" aria-label="Escolher data" />
        <p className="text-sm text-muted">{formatShortDate(dateISO)}</p>
      </div>

      <p className="text-sm text-muted">
        {kpis.scheduled} agendados · {kpis.done} pagos · {formatBRL(kpis.expectedCents)} previstos
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {dayOff ? (
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              const result = await removeDayOffAction(dateISO);
              setMessage(result.ok ? "Folga removida." : result.error);
              if (result.ok) router.refresh();
            }}
          >
            Remover folga deste dia
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              const result = await markDayOffAction(dateISO);
              setMessage(result.ok ? "Folga marcada." : result.error);
              if (result.ok) router.refresh();
            }}
          >
            Marcar folga neste dia
          </Button>
        )}
        {dayOff && <p className="text-sm text-blue">Este dia está de folga.</p>}
      </div>
      {daysOff.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {daysOff.map((item) => (
            <li key={item}>
              <button
                type="button"
                className="rounded-full border border-line px-3 py-1 text-sm text-muted hover:border-blue hover:text-blue"
                onClick={() => go(item)}
              >
                Folga {formatShortDate(item)}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <Input placeholder="Buscar por nome ou telefone" value={query} onChange={(event) => setQuery(event.target.value)} />
        <select
          className="min-h-11 rounded-xl border border-line bg-surface px-3"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filtrar por status"
        >
          <option value="todos">Todos</option>
          <option value="livre">Livres</option>
          <option value="PENDING">Aguardando</option>
          <option value="SCHEDULED">Agendado</option>
          <option value="DONE">Pago</option>
          <option value="CANCELED">Cancelado</option>
          <option value="NO_SHOW">Falta</option>
        </select>
        <Button type="button" variant={view === "lista" ? "primary" : "outline"} onClick={() => setView("lista")}>Lista</Button>
        <Button type="button" variant={view === "semana" ? "primary" : "outline"} onClick={() => setView("semana")}>Semana</Button>
      </div>

      {message && <p className="text-sm text-blue">{message}</p>}

      {view === "lista" ? (
        <div className="space-y-2">
          <table className="sr-only">
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.map((row) => (
            <div
              key={row.startMin}
              className={`flex items-center justify-between gap-3 rounded-xl border bg-surface p-3 ${SLOT_BORDER[adminSlotState({ dayOff, blocked: row.blocked, status: row.appointment?.status })]}`}
            >
              <button
                type="button"
                className="min-h-11 min-w-0 flex-1 text-left"
                onClick={() => row.appointment && setSelected(row)}
                disabled={!row.appointment}
              >
                <span className="font-display text-2xl text-blue">{formatMinutes(row.startMin)}</span>
                {row.appointment ? (
                  <span className="mt-1 block text-sm">
                    {row.appointment.clientName} · {row.appointment.serviceName} · {appointmentPrice(row.appointment.priceCents, row.appointment.fromPlan)}
                  </span>
                ) : (
                  <span className="mt-1 block text-sm text-muted">{row.blocked ? "Bloqueado" : dayOff ? "Folga" : "Livre"}</span>
                )}
              </button>
              {row.appointment ? (
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 max-sm:max-w-[48%]">
                  <StatusBadge status={row.appointment.status} />
                  {row.appointment.status === "PENDING" && (
                    <Button
                      type="button"
                      onClick={async () => {
                        const result = await adminAcceptAppointmentAction(row.appointment!.id);
                        setMessage(result.ok ? "Pedido aceito." : result.error);
                        router.refresh();
                      }}
                    >
                      Aceitar
                    </Button>
                  )}
                  {row.appointment.status === "SCHEDULED" && canMarkAttendance(row.appointment.status, row.appointment.dateISO, row.appointment.startMin) ? (
                    <>
                      <Button type="button" variant="success" onClick={() => void updateStatus(row.appointment!.id, "DONE")}>PAGO</Button>
                      <Button type="button" variant="outline" className="border-red text-red" onClick={() => void updateStatus(row.appointment!.id, "NO_SHOW")}>FALTA</Button>
                    </>
                  ) : (
                    <Button type="button" variant="danger" onClick={() => { setCancelReason(""); setCancelError(""); setCanceling(row.appointment); }}>
                      Desmarcar
                    </Button>
                  )}
                </div>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={async () => {
                    const result = await toggleBlockSlotAction(dateISO, row.startMin);
                    setMessage(result.ok ? (result.data.blocked ? "Horário bloqueado." : "Horário liberado.") : result.error);
                    router.refresh();
                  }}
                >
                  {row.blocked ? "Liberar" : "Bloquear"}
                </Button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-[720px] w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="p-2 text-left text-muted">Hora</th>
                {week.map((day) => (
                  <th key={day.dateISO} className="p-2 text-left text-muted">{formatShortDate(day.dateISO)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((slot) => (
                <tr key={slot.startMin} className="border-t border-line">
                  <td className="p-2 text-blue">{formatMinutes(slot.startMin)}</td>
                  {week.map((day) => {
                    const cell = day.rows.find((item) => item.startMin === slot.startMin);
                    const state = adminSlotState({ dayOff: day.dayOff, blocked: Boolean(cell?.blocked), status: cell?.appointment?.status });
                    return (
                      <td key={day.dateISO} className="p-1">
                        <div className={`rounded-lg border px-2 py-1 ${SLOT_BORDER[state]}`}>
                          {cell?.appointment ? cell.appointment.clientName : SLOT_LABEL[state] || "Livre"}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected?.appointment && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60" role="dialog" aria-modal="true" aria-label="Detalhes do agendamento">
          <div className="h-full w-full max-w-md overflow-y-auto border-l border-line bg-surface p-5">
            <h2 className="text-3xl">{selected.appointment.clientName}</h2>
            <p className="mt-2">
              <a className="text-blue" href={telHref(selected.appointment.clientPhone)}>{formatPhone(selected.appointment.clientPhone)}</a>
            </p>
            <a
              className="mt-2 inline-flex min-h-11 items-center text-sm text-blue"
              href={whatsappHref(selected.appointment.clientPhone, `Olá, ${selected.appointment.clientName}! Seu horário na ${shopName} está confirmado.`)}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
            <dl className="mt-4 space-y-2 text-sm">
              <div><dt className="text-muted">Serviço</dt><dd>{selected.appointment.serviceName}</dd></div>
              <div><dt className="text-muted">Valor</dt><dd>{appointmentPrice(selected.appointment.priceCents, selected.appointment.fromPlan)}</dd></div>
              <div><dt className="text-muted">Data e hora</dt><dd>{formatShortDate(selected.appointment.dateISO)} · {formatMinutes(selected.appointment.startMin)}</dd></div>
              <div><dt className="text-muted">Observação</dt><dd>{selected.appointment.note || "Sem observação"}</dd></div>
              <div><dt className="text-muted">Reservado em</dt><dd>{new Date(selected.appointment.createdAt).toLocaleString("pt-BR")}</dd></div>
            </dl>
            <div className="mt-5 grid gap-2">
              {selected.appointment.status === "PENDING" && (
                <Button
                  type="button"
                  onClick={async () => {
                    const result = await adminAcceptAppointmentAction(selected.appointment!.id);
                    setMessage(result.ok ? "Pedido aceito." : result.error);
                    setSelected(null);
                    router.refresh();
                  }}
                >
                  Aceitar pedido
                </Button>
              )}
              {canMarkAttendance(selected.appointment.status, selected.appointment.dateISO, selected.appointment.startMin) ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={selected.appointment.status === "DONE" ? "success" : "outline"}
                    className={selected.appointment.status === "DONE" ? undefined : "border-success text-success"}
                    aria-pressed={selected.appointment.status === "DONE"}
                    onClick={() => void updateStatus(selected.appointment!.id, "DONE")}
                  >
                    PAGO
                  </Button>
                  <Button
                    type="button"
                    variant={selected.appointment.status === "NO_SHOW" ? "danger" : "outline"}
                    className={selected.appointment.status === "NO_SHOW" ? undefined : "border-red text-red"}
                    aria-pressed={selected.appointment.status === "NO_SHOW"}
                    onClick={() => void updateStatus(selected.appointment!.id, "NO_SHOW")}
                  >
                    FALTA
                  </Button>
                </div>
              ) : selected.appointment.status === "SCHEDULED" ? (
                <p className="text-sm text-muted">PAGO e FALTA aparecem aqui quando o horário começar.</p>
              ) : null}
              <Button type="button" variant="danger" onClick={() => { setCancelReason(""); setCancelError(""); setCanceling(selected.appointment); }}>Cancelar</Button>
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  const nextDate = window.prompt("Nova data (AAAA-MM-DD)", dateISO);
                  const nextTime = window.prompt("Novo horário (HH:MM)", formatMinutes(selected.appointment!.startMin));
                  if (!nextDate || !nextTime) return;
                  const [hours, minutes] = nextTime.split(":").map(Number);
                  const result = await adminRescheduleAction({
                    appointmentId: selected.appointment!.id,
                    dateISO: nextDate,
                    startMin: hours * 60 + minutes,
                  });
                  setMessage(result.ok ? "Horário reagendado." : result.error);
                  setSelected(null);
                  router.refresh();
                }}
              >
                Reagendar
              </Button>
              <Button type="button" variant="ghost" onClick={() => setSelected(null)}>Fechar</Button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {canceling && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true" aria-labelledby="admin-cancel-title">
          <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-5">
            <h2 id="admin-cancel-title" className="text-3xl">Desmarcar horário?</h2>
            <p className="mt-2 text-sm text-ink">
              Você tem certeza que quer desmarcar o horário com “{canceling.clientName}” para o dia {formatShortDate(canceling.dateISO)} e horário {formatMinutes(canceling.startMin)}?
            </p>
            <label className="mt-3 block text-sm text-muted" htmlFor="cancel-reason">Motivo do cancelamento</label>
            <textarea
              id="cancel-reason"
              className="mt-1 min-h-24 w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink"
              maxLength={240}
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
              placeholder="Escreva o motivo para o cliente"
            />
            {cancelError && <p className="mt-2 text-sm text-red" role="alert">{cancelError}</p>}
            <div className="mt-4 flex gap-2">
              <Button type="button" variant="outline" disabled={cancelBusy} onClick={() => setCanceling(null)}>Voltar</Button>
              <Button
                type="button"
                variant="danger"
                disabled={cancelBusy || cancelReason.trim().length < 3}
                onClick={async () => {
                  setCancelBusy(true);
                  setCancelError("");
                  const result = await adminUpdateStatusAction(canceling.id, "CANCELED", cancelReason);
                  setCancelBusy(false);
                  if (!result.ok) {
                    setCancelError(result.error);
                    return;
                  }
                  setMessage("Horário desmarcado.");
                  window.dispatchEvent(new Event(ATTENDANCE_CHANGED_EVENT));
                  setCanceling(null);
                  setSelected(null);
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

      {creating && typeof document !== "undefined" && createPortal(
        <NewAppointmentModal
          dateISO={dateISO}
          services={services}
          clients={clients}
          onClose={() => setCreating(false)}
          onDone={(text) => {
            setMessage(text);
            setCreating(false);
            router.refresh();
          }}
        />,
        document.body,
      )}
    </div>
  );

  async function updateStatus(id: string, status: "DONE" | "CANCELED" | "NO_SHOW") {
    const result = await adminUpdateStatusAction(id, status);
    setMessage(result.ok ? (status === "DONE" ? "Marcado como PAGO." : status === "NO_SHOW" ? "Marcado como FALTA." : "Status atualizado.") : result.error);
    if (result.ok) window.dispatchEvent(new Event(ATTENDANCE_CHANGED_EVENT));
    setSelected(null);
    router.refresh();
  }
}

function NewAppointmentModal({
  dateISO,
  services,
  clients,
  onClose,
  onDone,
}: {
  dateISO: string;
  services: ServiceOption[];
  clients: ClientOption[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [mode, setMode] = useState<"existente" | "novo">("existente");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [startMin, setStartMin] = useState(480);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true">
      <form
        className="w-full max-w-md space-y-3 rounded-xl border border-line bg-surface p-5"
        onSubmit={async (event) => {
          event.preventDefault();
          const result = await adminCreateAppointmentAction({
            dateISO,
            startMin,
            serviceId,
            note,
            clientId: mode === "existente" ? clientId : undefined,
            clientName: mode === "novo" ? name : undefined,
            clientPhone: mode === "novo" ? phone : undefined,
            clientPin: mode === "novo" ? pin : undefined,
          });
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onDone("Agendamento criado.");
        }}
      >
        <h2 className="text-3xl">Novo agendamento</h2>
        <div className="flex gap-2">
          <Button type="button" variant={mode === "existente" ? "primary" : "outline"} onClick={() => setMode("existente")}>Cliente existente</Button>
          <Button type="button" variant={mode === "novo" ? "primary" : "outline"} onClick={() => setMode("novo")}>Novo cliente</Button>
        </div>
        {mode === "existente" ? (
          <select className="min-h-11 w-full rounded-xl border border-line bg-bg px-3" value={clientId} onChange={(event) => setClientId(event.target.value)}>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>{client.name} · {formatPhone(client.phone)}</option>
            ))}
          </select>
        ) : (
          <>
            <Input placeholder="Nome" value={name} onChange={(event) => setName(event.target.value)} />
            <Input placeholder="(44) 99999-9999" value={phone} onChange={(event) => setPhone(event.target.value)} />
            <Input placeholder="PIN inicial" inputMode="numeric" maxLength={4} value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />
          </>
        )}
        <select className="min-h-11 w-full rounded-xl border border-line bg-bg px-3" value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
          {services.map((service) => (
            <option key={service.id} value={service.id}>{service.name}</option>
          ))}
        </select>
        <select className="min-h-11 w-full rounded-xl border border-line bg-bg px-3" value={startMin} onChange={(event) => setStartMin(Number(event.target.value))}>
          {Array.from({ length: 13 }, (_, index) => 480 + index * 60).map((slot) => (
            <option key={slot} value={slot}>{formatMinutes(slot)}</option>
          ))}
        </select>
        <Input placeholder="Observação" value={note} onChange={(event) => setNote(event.target.value)} />
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
          <Button type="submit">Salvar</Button>
        </div>
      </form>
    </div>
  );
}
