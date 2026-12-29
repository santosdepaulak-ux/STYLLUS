"use client";
import { useShop } from "@/components/tenant/shop-context";

import { useEffect, useMemo, useState } from "react";
import Link from "@/components/tenant/link";
import { useRouter } from "@/components/tenant/navigation";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatLongDate, formatMinutes, formatMonthTitle, todayISO } from "@/lib/datetime";
import { formatBRL, formatDuration } from "@/lib/money";
import { formatPhone, whatsappHref } from "@/lib/phone";
import { buildAppointmentICS } from "@/lib/ics";
import {
  bookAppointmentAction,
  fetchDayAvailability,
  fetchMonthAvailability,
} from "@/server/actions/appointments";
import type { DayAvailability } from "@/lib/availability";
import { SLOT_BORDER, SLOT_LABEL } from "@/lib/slot-state";
import { ServiceIcon } from "@/components/ui/service-icon";

type ServiceOption = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  durationMin: number;
  icon: string;
};

type WizardProps = {
  clientName: string;
  clientPhone: string;
  services: ServiceOption[];
  initialNote: string;
  rescheduleId?: string;
  closeMin: number;
  chooseService: boolean;
  requireApproval: boolean;
  homeHref: string;
  shopWhatsapp: string;
  plan?: { name: string; serviceIds: string[]; remaining: number | null } | null;
  afterSuccess?: React.ReactNode;
};

const FULL_STEPS = ["Dia", "Horário", "Serviço", "Confirmar"];
const SIMPLE_STEPS = ["Dia", "Horário", "Confirmar"];

export function BookingWizard({
  clientName,
  clientPhone,
  services,
  initialNote,
  rescheduleId,
  closeMin,
  chooseService,
  requireApproval,
  homeHref,
  shopWhatsapp,
  plan = null,
  afterSuccess = null,
}: WizardProps) {
  const router = useRouter();
  const { name: shopName } = useShop();
  const today = todayISO();
  const [step, setStep] = useState(0);
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [month, setMonth] = useState(Number(today.slice(5, 7)) - 1);
  const [monthDays, setMonthDays] = useState<DayAvailability[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [day, setDay] = useState<DayAvailability | null>(null);
  const [startMin, setStartMin] = useState<number | null>(null);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [note, setNote] = useState(initialNote);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ id: string } | null>(null);

  const steps = chooseService ? FULL_STEPS : SIMPLE_STEPS;
  const confirmStep = chooseService ? 3 : 2;
  const coveredByPlan = (id: string) =>
    Boolean(plan && (plan.serviceIds.length === 0 || plan.serviceIds.includes(id)) && (plan.remaining === null || plan.remaining > 0));
  const priceLabel = (service: ServiceOption) => (coveredByPlan(service.id) ? "Plano" : formatBRL(service.priceCents));
  const selectedService = chooseService
    ? services.find((service) => service.id === serviceId) ?? null
    : services[0] ?? null;

  useEffect(() => {
    void refreshMonth(year, month);
  }, [year, month]);

  async function refreshMonth(nextYear: number, nextMonth: number) {
    setLoading(true);
    const result = await fetchMonthAvailability(nextYear, nextMonth);
    setLoading(false);
    if (result.ok) setMonthDays(result.data);
  }

  async function chooseDate(date: string) {
    setError("");
    setSelectedDate(date);
    setStartMin(null);
    setServiceId(null);
    const result = await fetchDayAvailability(date);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDay(result.data);
    setStep(1);
  }

  function chooseSlot(slot: number) {
    setStartMin(slot);
    setServiceId(chooseService ? null : services[0]?.id ?? null);
    setStep(2);
  }

  async function confirm() {
    const bookingServiceId = chooseService ? serviceId : services[0]?.id;
    if (!selectedDate || startMin === null || !bookingServiceId || submitting) return;
    setSubmitting(true);
    setError("");
    if (day) {
      setDay({
        ...day,
        available: Math.max(0, day.available - 1),
        slots: day.slots.map((item) =>
          item.startMin === startMin
            ? { ...item, available: false, reason: "ocupado", state: requireApproval ? "aguardando" : "aceito" }
            : item,
        ),
      });
    }
    const result = await bookAppointmentAction({
      serviceId: bookingServiceId,
      dateISO: selectedDate,
      startMin,
      note,
      rescheduleId,
    });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      const refreshed = await fetchDayAvailability(selectedDate);
      if (refreshed.ok) setDay(refreshed.data);
      setStep(1);
      return;
    }
    setSuccess(result.data);
    router.refresh();
  }

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const blanks = Array.from({ length: firstWeekday }, (_, index) => ({ key: `b-${index}`, day: null as DayAvailability | null }));
    return [...blanks, ...monthDays.map((item) => ({ key: item.date, day: item }))];
  }, [monthDays, month, year]);

  if (success && selectedDate && startMin !== null && selectedService) {
    const ics = buildAppointmentICS({
      id: success.id,
      dateISO: selectedDate,
      startMin,
      endMin: startMin + 60,
      serviceName: selectedService.name,
      clientName,
      shopName,
    });
    const message = `Olá! Enviei um pedido de horário na ${shopName}: ${formatLongDate(selectedDate)} às ${formatMinutes(startMin)}, ${selectedService.name}. Aguardo a confirmação.`;

    return (
      <section className="animate-rise space-y-5">
        <div className="mx-auto flex h-20 w-20 animate-check items-center justify-center rounded-full border border-blue bg-blue/10">
          <Check className="h-10 w-10 text-blue" aria-hidden />
        </div>
        <h1 className="text-center text-4xl">{requireApproval ? "Pedido enviado" : "Horário marcado"}</h1>
        <p className="text-center text-sm text-muted">
          {requireApproval
            ? "O horário só fica confirmado depois que a barbearia aceitar."
            : "Seu horário já está confirmado."}
        </p>
        <div className="rounded-xl border border-blue/40 bg-surface p-4">
          <p>{formatLongDate(selectedDate)}</p>
          <p className="text-blue">{formatMinutes(startMin)}</p>
          {chooseService && (
            <>
              <p>{selectedService.name}</p>
              <p>{coveredByPlan(selectedService.id) ? `Pago pelo plano ${plan?.name}` : formatBRL(selectedService.priceCents)}</p>
            </>
          )}
        </div>
        <div className="grid gap-3">
          <Button
            type="button"
            onClick={() => {
              const blob = new Blob([ics], { type: "text/calendar" });
              const url = URL.createObjectURL(blob);
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = "agendamento.ics";
              anchor.click();
              URL.revokeObjectURL(url);
            }}
          >
            Adicionar ao calendário
          </Button>
          <Button asChild variant="outline">
            <a href={whatsappHref(shopWhatsapp, message)} target="_blank" rel="noreferrer">
              Avisar no WhatsApp
            </a>
          </Button>
          {homeHref === "/agendar" ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSuccess(null);
                setStep(0);
                setSelectedDate(null);
                setStartMin(null);
                setServiceId(null);
                router.refresh();
              }}
            >
              Voltar à agenda
            </Button>
          ) : (
            <Button asChild variant="ghost">
              <Link href={homeHref}>Voltar ao início</Link>
            </Button>
          )}
        </div>
        {afterSuccess}
      </section>
    );
  }

  return (
    <section className="space-y-5 animate-rise">
      <div>
        <h1 className="text-4xl">Agendar</h1>
        <p className="text-sm text-muted">
          {chooseService
            ? "Escolha o dia, depois o horário e só então o serviço."
            : "Escolha o dia e o horário."}
        </p>
      </div>

      <ol className={`grid gap-2 ${steps.length === 4 ? "grid-cols-4" : "grid-cols-3"}`} aria-label="Progresso do agendamento">
        {steps.map((label, index) => (
          <li key={label} className="text-center">
            <div className={`h-1 rounded-full ${index <= step ? "bg-blue" : "bg-line"}`} />
            <span className={`mt-1 block text-[11px] ${index === step ? "text-blue" : "text-muted"}`}>{label}</span>
          </li>
        ))}
      </ol>

      {step > 0 && (
        <Button type="button" variant="ghost" onClick={() => setStep((current) => Math.max(0, current - 1))}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
          Voltar
        </Button>
      )}

      {error && <p className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{error}</p>}

      {step === 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              aria-label="Mês anterior"
              onClick={() => {
                const date = new Date(Date.UTC(year, month - 1, 1));
                setYear(date.getUTCFullYear());
                setMonth(date.getUTCMonth());
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h2 className="text-2xl">{formatMonthTitle(year, month)}</h2>
            <Button
              type="button"
              variant="outline"
              aria-label="Próximo mês"
              onClick={() => {
                const date = new Date(Date.UTC(year, month + 1, 1));
                setYear(date.getUTCFullYear());
                setMonth(date.getUTCMonth());
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">
            {["D", "S", "T", "Q", "Q", "S", "S"].map((label, index) => (
              <span key={`${label}-${index}`}>{label}</span>
            ))}
          </div>
          <div
            className="grid grid-cols-7 gap-1"
            role="grid"
            aria-label="Calendário do mês"
            onKeyDown={(event) => {
              const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not([disabled])"));
              const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
              if (index < 0) return;
              const columns = 7;
              let next = index;
              if (event.key === "ArrowRight") next = Math.min(buttons.length - 1, index + 1);
              if (event.key === "ArrowLeft") next = Math.max(0, index - 1);
              if (event.key === "ArrowDown") next = Math.min(buttons.length - 1, index + columns);
              if (event.key === "ArrowUp") next = Math.max(0, index - columns);
              if (next !== index) {
                event.preventDefault();
                buttons[next]?.focus();
              }
            }}
          >
            {calendarCells.map((cell) => {
              if (!cell.day) return <div key={cell.key} />;
              const disabled = cell.day.closed || cell.day.past || cell.day.available === 0;
              const label = cell.day.closed ? (cell.day.closedLabel ?? "Fechado") : cell.day.available === 0 && !cell.day.past ? "Sem vagas" : `${cell.day.available} vagas`;
              return (
                <button
                  key={cell.key}
                  type="button"
                  role="gridcell"
                  disabled={disabled || loading}
                  aria-disabled={disabled}
                  aria-label={`${cell.day.date}, ${label}`}
                  onClick={() => void chooseDate(cell.day!.date)}
                  className={`flex min-h-14 flex-col items-center justify-center rounded-xl border bg-surface text-sm transition duration-200 ease-out hover:-translate-y-0.5 disabled:hover:translate-y-0 ${cell.day.closedLabel === "Folga" ? `${SLOT_BORDER.folga} disabled:opacity-70` : "border-line hover:border-blue disabled:opacity-40"}`}
                >
                  <span>{Number(cell.day.date.slice(8))}</span>
                  <span className="text-[10px] text-muted">{cell.day.closed ? (cell.day.closedLabel ?? "Fechado") : cell.day.past ? "" : cell.day.available === 0 ? "Sem vagas" : `${cell.day.available} vagas`}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === 1 && day && (
        <div className="space-y-3">
          <p className="text-sm text-muted">
            {day.slots.length} horários · {day.slots.filter((slot) => slot.available).length} disponíveis
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {day.slots.map((slot) => {
              const label = SLOT_LABEL[slot.state];
              const faded = slot.state === "passado";
              return (
                <button
                  key={slot.startMin}
                  type="button"
                  disabled={!slot.available}
                  aria-disabled={!slot.available}
                  aria-label={label ? `${formatMinutes(slot.startMin)}, ${label}` : formatMinutes(slot.startMin)}
                  onClick={() => chooseSlot(slot.startMin)}
                  className={`flex min-h-12 flex-col items-center justify-center rounded-xl border bg-surface text-sm transition duration-200 ease-out disabled:cursor-not-allowed ${SLOT_BORDER[slot.state]} ${slot.available ? "hover:border-blue" : ""} ${faded ? "opacity-40 line-through" : ""}`}
                >
                  <span>{formatMinutes(slot.startMin)}</span>
                  {label && <span className="text-[10px] text-muted">{label}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {chooseService && step === 2 && startMin !== null && (
        <div className="space-y-3">
          <p className="text-sm text-muted">Escolha o serviço.</p>
          <div className="grid gap-3">
            {services.map((service) => {
              const selected = service.id === serviceId;
              const fits = serviceFits(startMin, service.durationMin, day, closeMin);
              return (
                <button
                  key={service.id}
                  type="button"
                  disabled={!fits}
                  onClick={() => {
                    setServiceId(service.id);
                    setStep(3);
                  }}
                  className={`rounded-xl border bg-surface p-4 text-left transition duration-200 ease-out hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "border-blue" : "border-line"}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <ServiceIcon icon={service.icon} name={service.name} />
                    <div className="min-w-0 flex-1">
                      <p className="text-lg text-ink">{service.name}</p>
                      <p className="text-sm text-muted">{service.description}</p>
                      <p className="mt-1 text-xs text-muted">Duração: {formatDuration(service.durationMin)}</p>
                      {!fits && <p className="mt-1 text-xs text-danger">Não cabe neste horário.</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-display text-3xl text-blue">{priceLabel(service)}</p>
                      {coveredByPlan(service.id) && <p className="text-xs text-success">Incluído no plano</p>}
                      {selected && <Check className="ml-auto h-5 w-5 text-blue" aria-hidden />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === confirmStep && selectedDate && startMin !== null && selectedService && (
        <div className="space-y-4">
          <div className="rounded-xl border border-blue/40 bg-surface p-4">
          <p>{formatLongDate(selectedDate)}</p>
          <p className="text-blue">{formatMinutes(startMin)}</p>
          {chooseService && (
            <>
              <p>{selectedService.name}</p>
              <p>{coveredByPlan(selectedService.id) ? `Pago pelo plano ${plan?.name}` : formatBRL(selectedService.priceCents)}</p>
              <p className="text-sm text-muted">Duração: {formatDuration(selectedService.durationMin)}</p>
            </>
          )}
            <p className="mt-2 text-sm text-muted">{clientName}</p>
            <p className="text-sm text-muted">{formatPhone(clientPhone)}</p>
          </div>
          <label className="block space-y-2">
            <span className="text-sm text-muted">Observação (opcional)</span>
            <Textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={240} />
          </label>
          <Button type="button" className="w-full" disabled={submitting} onClick={() => void confirm()}>
            {submitting ? "Confirmando..." : "Confirmar agendamento"}
          </Button>
        </div>
      )}
    </section>
  );
}

function serviceFits(startMin: number, durationMin: number, day: DayAvailability | null, closeMin: number) {
  if (!day) return false;
  const endMin = startMin + durationMin;
  if (endMin > closeMin) return false;
  return day.slots
    .filter((slot) => slot.startMin > startMin && slot.startMin < endMin)
    .every((slot) => slot.available);
}
