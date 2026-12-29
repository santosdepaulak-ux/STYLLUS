"use client";
import { useShop } from "@/components/tenant/shop-context";
import { withShop } from "@/lib/shop-path";

import Link from "@/components/tenant/link";
import { useState } from "react";
import { useRouter } from "@/components/tenant/navigation";
import { ChevronLeft, ChevronRight, Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatShortDate } from "@/lib/datetime";
import type { FinanceSummary } from "@/lib/finance-rules";
import { formatBRL } from "@/lib/money";
import { addExpenseAction, deleteExpenseAction } from "@/server/actions/expenses";

type Expense = { id: string; description: string; category: string; amountCents: number; dateISO: string };

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-muted">sem comparação com o mês anterior</span>;
  const up = value >= 0;
  return (
    <span className={`text-xs ${up ? "text-success" : "text-red"}`}>
      {up ? "+" : ""}{value}% em relação ao mês anterior
    </span>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-3xl text-ink">{value}</p>
      {hint}
    </div>
  );
}

export function FinanceBoard(props: {
  monthTitle: string;
  monthKey: string;
  previousKey: string;
  nextKey: string;
  isCurrentMonth: boolean;
  defaultExpenseDate: string;
  summary: FinanceSummary;
  revenueChange: number | null;
  profitChange: number | null;
  doneCount: number;
  planVisits: number;
  averageTicketCents: number;
  expectedCents: number;
  noShows: number;
  topServices: { name: string; count: number; cents: number }[];
  daily: { dateISO: string; cents: number }[];
  expenses: Expense[];
  categories: string[];
}) {
  const router = useRouter();
  const { slug } = useShop();
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(props.categories[0] ?? "Outros");
  const [amount, setAmount] = useState("");
  const [dateISO, setDateISO] = useState(props.defaultExpenseDate);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const { summary } = props;
  const maxDay = Math.max(1, ...props.daily.map((item) => item.cents));

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">Finanças</h1>
        <Button asChild variant="outline">
          <a href={withShop(slug, `/api/admin/financas?mes=${props.monthKey}`)}>
            <Download className="h-4 w-4" aria-hidden />
            Exportar planilha
          </a>
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button asChild variant="outline" aria-label="Mês anterior">
          <Link href={`/admin/financas?mes=${props.previousKey}`}><ChevronLeft className="h-4 w-4" /></Link>
        </Button>
        <p className="min-w-40 text-center font-display text-2xl">{props.monthTitle}</p>
        <Button asChild variant="outline" aria-label="Próximo mês">
          <Link href={`/admin/financas?mes=${props.nextKey}`}><ChevronRight className="h-4 w-4" /></Link>
        </Button>
        {!props.isCurrentMonth && (
          <Button asChild variant="ghost">
            <Link href="/admin/financas">Mês atual</Link>
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Faturamento" value={formatBRL(summary.revenueCents)} hint={<Change value={props.revenueChange} />} />
        <Stat label="Despesas" value={formatBRL(summary.expensesCents)} />
        <div className={`rounded-xl border-2 p-4 ${summary.profitCents >= 0 ? "border-success bg-success/10" : "border-red bg-red/10"}`}>
          <p className="text-sm text-muted">Lucro</p>
          <p className={`font-display text-3xl ${summary.profitCents >= 0 ? "text-success" : "text-red"}`}>{formatBRL(summary.profitCents)}</p>
          <Change value={props.profitChange} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Serviços" value={formatBRL(summary.servicesCents)} hint={<p className="text-xs text-muted">{props.doneCount} atendimentos pagos</p>} />
        <Stat label="Loja" value={formatBRL(summary.shopCents)} hint={<p className="text-xs text-muted">Vendas com pagamento confirmado</p>} />
        <Stat label="Planos" value={formatBRL(summary.plansCents)} hint={<p className="text-xs text-muted">{props.planVisits} atendimentos pelo plano</p>} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Ticket médio" value={formatBRL(props.averageTicketCents)} />
        <Stat label="Agendado a receber" value={formatBRL(props.expectedCents)} />
        <Stat label="Faltas" value={String(props.noShows)} />
      </div>

      <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-2xl">Faturamento por dia</h2>
        <div className="flex h-40 items-end gap-[3px]" role="img" aria-label="Gráfico de faturamento por dia">
          {props.daily.map((item) => (
            <div key={item.dateISO} className="group relative flex h-full flex-1 items-end">
              <div
                className={`w-full rounded-t ${item.cents > 0 ? "bg-blue" : "bg-line"}`}
                style={{ height: `${Math.max(2, (item.cents / maxDay) * 100)}%` }}
                title={`${formatShortDate(item.dateISO)}: ${formatBRL(item.cents)}`}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted">
          <span>{formatShortDate(props.daily[0]?.dateISO ?? "2026-01-01").slice(0, 5)}</span>
          <span>{formatShortDate(props.daily.at(-1)?.dateISO ?? "2026-01-01").slice(0, 5)}</span>
        </div>
      </section>

      <section className="space-y-2 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-2xl">Serviços mais feitos</h2>
        {props.topServices.length === 0 ? (
          <p className="text-sm text-muted">Nenhum atendimento pago neste mês.</p>
        ) : (
          <ul className="space-y-2">
            {props.topServices.map((item) => (
              <li key={item.name} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-ink">{item.name}</span>
                <span className="text-muted">{item.count}x · {formatBRL(item.cents)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-2xl">Despesas</h2>
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            setSaving(true);
            setError("");
            setMessage("");
            const result = await addExpenseAction({ description, category, amount, dateISO });
            setSaving(false);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            setDescription("");
            setAmount("");
            setMessage("Despesa lançada.");
            router.refresh();
          }}
        >
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="expense-description">Descrição</Label>
            <Input id="expense-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Ex.: aluguel de dezembro" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="expense-category">Categoria</Label>
            <select
              id="expense-category"
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {props.categories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="expense-amount">Valor</Label>
            <Input id="expense-amount" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="150,00" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="expense-date">Data</Label>
            <Input id="expense-date" type="date" value={dateISO} onChange={(event) => setDateISO(event.target.value)} />
          </div>
          <div className="flex items-end">
            <Button type="submit" className="w-full" disabled={saving}>{saving ? "Lançando..." : "Lançar despesa"}</Button>
          </div>
        </form>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        {message && <p className="text-sm text-blue" role="status">{message}</p>}
        {props.expenses.length === 0 ? (
          <p className="text-sm text-muted">Nenhuma despesa lançada neste mês.</p>
        ) : (
          <ul className="space-y-2">
            {props.expenses.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
                <div className="min-w-0">
                  <p className="truncate text-ink">{item.description}</p>
                  <p className="text-sm text-muted">{item.category} · {formatShortDate(item.dateISO)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-red">-{formatBRL(item.amountCents)}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={`Apagar despesa ${item.description}`}
                    onClick={async () => {
                      const result = await deleteExpenseAction(item.id);
                      setMessage(result.ok ? "Despesa apagada." : result.error);
                      if (result.ok) router.refresh();
                    }}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
