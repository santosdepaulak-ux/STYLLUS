export type FinanceEntry = {
  dateISO: string;
  kind: "SERVICO" | "LOJA" | "PLANO" | "DESPESA";
  description: string;
  amountCents: number;
};

export type FinanceSummary = {
  servicesCents: number;
  shopCents: number;
  plansCents: number;
  revenueCents: number;
  expensesCents: number;
  profitCents: number;
};

export function summarize(entries: FinanceEntry[]): FinanceSummary {
  const sum = (kind: FinanceEntry["kind"]) =>
    entries.filter((entry) => entry.kind === kind).reduce((total, entry) => total + entry.amountCents, 0);
  const servicesCents = sum("SERVICO");
  const shopCents = sum("LOJA");
  const plansCents = sum("PLANO");
  const expensesCents = sum("DESPESA");
  const revenueCents = servicesCents + shopCents + plansCents;
  return {
    servicesCents,
    shopCents,
    plansCents,
    revenueCents,
    expensesCents,
    profitCents: revenueCents - expensesCents,
  };
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

export function dailyRevenue(entries: FinanceEntry[], days: string[]): { dateISO: string; cents: number }[] {
  return days.map((dateISO) => ({
    dateISO,
    cents: entries
      .filter((entry) => entry.dateISO === dateISO && entry.kind !== "DESPESA")
      .reduce((total, entry) => total + entry.amountCents, 0),
  }));
}

function csvCell(value: string): string {
  return /[";\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCSV(entries: FinanceEntry[]): string {
  const labels = { SERVICO: "Serviço", LOJA: "Loja", PLANO: "Plano", DESPESA: "Despesa" } as const;
  const lines = entries.map((entry) => {
    const [year, month, day] = entry.dateISO.split("-");
    const signed = entry.kind === "DESPESA" ? -entry.amountCents : entry.amountCents;
    const value = (signed / 100).toFixed(2).replace(".", ",");
    return [`${day}/${month}/${year}`, labels[entry.kind], csvCell(entry.description), value].join(";");
  });
  return ["Data;Tipo;Descrição;Valor (R$)", ...lines].join("\n");
}
