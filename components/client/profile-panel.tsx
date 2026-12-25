"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/ui/badge";
import { PhoneField } from "@/components/auth/phone-field";
import { formatLongDate, formatMinutes, formatShortDate } from "@/lib/datetime";
import { formatBRL } from "@/lib/money";
import { formatPhone, maskPhoneInput } from "@/lib/phone";
import { logoutAction } from "@/server/actions/auth";
import { cancelAppointmentAction } from "@/server/actions/appointments";
import { changePinAction, loadMoreHistoryAction, updateProfileAction } from "@/server/actions/profile";
import type { AppointmentStatus } from "@prisma/client";

type HistoryItem = {
  id: string;
  dateISO: string;
  startMin: number;
  serviceName: string;
  priceCents: number;
  status: AppointmentStatus;
};

type Upcoming = {
  id: string;
  dateISO: string;
  startMin: number;
  serviceName: string;
  priceCents: number;
  status?: "PENDING" | "SCHEDULED";
};

export function ProfilePanel({
  name,
  phone,
  stats,
  nextAppointment,
  upcoming,
  history,
  historyTotal,
  pending = false,
}: {
  name: string;
  phone: string;
  stats: { cutsMonth: number; cutsYear: number; spendMonthCents: number; spendYearCents: number };
  nextAppointment: Upcoming | null;
  upcoming: Upcoming[];
  history: HistoryItem[];
  historyTotal: number;
  pending?: boolean;
}) {
  const router = useRouter();
  const [items, setItems] = useState(history);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [message, setMessage] = useState("");
  const [editName, setEditName] = useState(name);
  const [editPhone, setEditPhone] = useState(maskPhoneInput(phone));
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  async function cancel() {
    if (!nextAppointment) return;
    const result = await cancelAppointmentAction(nextAppointment.id);
    setConfirmCancel(false);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6 animate-rise">
      <header className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-gold bg-surface font-display text-2xl text-gold">
          {initials}
        </div>
        <div>
          <h1 className="text-4xl">{name}</h1>
          <p className="text-sm text-muted">
            {formatPhone(phone)} <span className="ml-2 rounded-full border border-success/40 px-2 py-0.5 text-xs text-success">verificado</span>
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3">
        <StatCard label="Cortes no mês" value={String(stats.cutsMonth)} />
        <StatCard label="Cortes no ano" value={String(stats.cutsYear)} />
        <StatCard label="Gasto no mês" value={formatBRL(stats.spendMonthCents)} />
        <StatCard label="Gasto no ano" value={formatBRL(stats.spendYearCents)} />
      </section>

      {nextAppointment ? (
        <section className="rounded-xl border border-gold bg-gold/10 p-4">
          <p className="text-xs tracking-[0.2em] text-gold">{pending ? "PEDIDO AGUARDANDO" : "PRÓXIMO AGENDAMENTO"}</p>
          <h2 className="mt-1 text-3xl">{formatLongDate(nextAppointment.dateISO)}</h2>
          <p className="text-gold-light">{formatMinutes(nextAppointment.startMin)}</p>
          <p>{nextAppointment.serviceName}</p>
          <p>{formatBRL(nextAppointment.priceCents)}</p>
          {pending && <p className="mt-2 text-sm text-muted">Aguardando a barbearia aceitar este pedido.</p>}
          <div className="mt-4 flex gap-2">
            {!pending && (
              <Button asChild variant="outline">
                <Link href={`/agendar?reagendar=${nextAppointment.id}`}>Reagendar</Link>
              </Button>
            )}
            <Button type="button" variant="danger" onClick={() => setConfirmCancel(true)}>
              Cancelar
            </Button>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-line bg-surface p-4">
          <p className="text-muted">Você não tem horário marcado.</p>
          <Button asChild className="mt-3">
            <Link href="/agendar">Agendar horário</Link>
          </Button>
        </section>
      )}

      {upcoming.length > 1 && (
        <section className="space-y-2">
          <h2 className="text-2xl">Próximos horários</h2>
          {upcoming.slice(1).map((item) => (
            <div key={item.id} className="rounded-xl border border-line bg-surface p-3">
              <p>{formatShortDate(item.dateISO)} · {formatMinutes(item.startMin)}</p>
              <p className="text-sm text-muted">{item.serviceName} · {formatBRL(item.priceCents)}</p>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-2xl">Histórico</h2>
        {items.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface p-5 text-center">
            <p className="text-muted">Você ainda não tem cortes concluídos.</p>
            <Button asChild className="mt-3">
              <Link href="/agendar">Agendar meu primeiro corte</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id} className="flex items-center justify-between rounded-xl border border-line bg-surface p-3">
                <div>
                  <p>{formatShortDate(item.dateISO)} · {formatMinutes(item.startMin)}</p>
                  <p className="text-sm text-muted">{item.serviceName} · {formatBRL(item.priceCents)}</p>
                </div>
                <StatusBadge status={item.status} />
              </li>
            ))}
          </ul>
        )}
        {items.length < historyTotal && (
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              const result = await loadMoreHistoryAction(items.length);
              if (result.ok) setItems((current) => [...current, ...result.data]);
            }}
          >
            Carregar mais
          </Button>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-2xl">Seus dados</h2>
        <div className="space-y-2">
          <Label htmlFor="edit-name">Nome</Label>
          <Input id="edit-name" value={editName} onChange={(event) => setEditName(event.target.value)} />
        </div>
        <PhoneField id="edit-phone" value={editPhone} onChange={setEditPhone} />
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            const result = await updateProfileAction({ name: editName, phone: editPhone });
            setMessage(result.ok ? "Dados atualizados." : result.error);
            if (result.ok) router.refresh();
          }}
        >
          Salvar dados
        </Button>
        <div className="space-y-2 pt-2">
          <Label htmlFor="current-pin">PIN atual</Label>
          <Input id="current-pin" inputMode="numeric" maxLength={4} value={currentPin} onChange={(event) => setCurrentPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />
          <Label htmlFor="new-pin">Novo PIN</Label>
          <Input id="new-pin" inputMode="numeric" maxLength={4} value={newPin} onChange={(event) => setNewPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />
          <Label htmlFor="confirm-pin">Confirmar novo PIN</Label>
          <Input id="confirm-pin" inputMode="numeric" maxLength={4} value={confirmPin} onChange={(event) => setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            const result = await changePinAction({ currentPin, newPin, confirmPin });
            setMessage(result.ok ? "PIN atualizado." : result.error);
          }}
        >
          Trocar PIN
        </Button>
        {message && <p className="text-sm text-gold-light" role="status">{message}</p>}
        <Button type="button" variant="ghost" onClick={() => void logoutAction()}>
          Sair
        </Button>
      </section>

      {confirmCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true" aria-labelledby="cancel-title">
          <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-5">
            <h2 id="cancel-title" className="text-3xl">Cancelar horário?</h2>
            <p className="mt-2 text-sm text-muted">A vaga volta a ficar disponível para outro cliente.</p>
            <div className="mt-4 flex gap-2">
              <Button type="button" variant="outline" onClick={() => setConfirmCancel(false)}>Voltar</Button>
              <Button type="button" variant="danger" onClick={() => void cancel()}>Confirmar cancelamento</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 transition duration-200 ease-out hover:-translate-y-0.5">
      <p className="font-display text-4xl text-gold">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
