"use client";
import { useShop } from "@/components/tenant/shop-context";

import { useMemo, useState } from "react";
import { useRouter } from "@/components/tenant/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatShortDate } from "@/lib/datetime";
import { formatBRL } from "@/lib/money";
import { formatPhone, whatsappHref } from "@/lib/phone";
import { redeemLoyaltyAction } from "@/server/actions/loyalty";
import type { ClientReportRow } from "@/server/queries/clients";

type Filter = "sumidos" | "faltosos" | "gastam" | "fidelidade" | "todos";

const AWAY_DAYS = 30;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "sumidos", label: `Sumidos há ${AWAY_DAYS}+ dias` },
  { id: "faltosos", label: "Faltosos" },
  { id: "gastam", label: "Quem mais gasta" },
  { id: "fidelidade", label: "Prêmio disponível" },
  { id: "todos", label: "Todos" },
];

function message(filter: Filter, row: ClientReportRow, shopName: string) {
  const first = row.name.split(" ")[0];
  if (filter === "sumidos") return `Olá, ${first}! Sentimos sua falta na ${shopName}. Que tal marcar um horário esta semana?`;
  if (filter === "faltosos") return `Olá, ${first}! Notamos que você não pôde vir ao último horário. Quer remarcar?`;
  if (filter === "fidelidade") return `Olá, ${first}! Seu cartão fidelidade está completo: ${row.loyalty?.reward}. Venha usar!`;
  return `Olá, ${first}! Tudo bem? Aqui é da ${shopName}.`;
}

export function ClientsBoard({ rows }: { rows: ClientReportRow[] }) {
  const router = useRouter();
  const { name: shopName } = useShop();
  const [filter, setFilter] = useState<Filter>("sumidos");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const loyaltyOn = rows.some((row) => row.loyalty);

  const visible = useMemo(() => {
    let list = rows;
    if (filter === "sumidos") {
      list = rows
        .filter((row) => row.daysAway !== null && row.daysAway >= AWAY_DAYS && !row.nextISO)
        .sort((a, b) => (b.daysAway ?? 0) - (a.daysAway ?? 0));
    } else if (filter === "faltosos") {
      list = rows.filter((row) => row.noShows > 0).sort((a, b) => b.noShows - a.noShows);
    } else if (filter === "gastam") {
      list = rows.filter((row) => row.spentCents > 0).sort((a, b) => b.spentCents - a.spentCents);
    } else if (filter === "fidelidade") {
      list = rows.filter((row) => row.loyalty?.rewardReady);
    }
    const term = query.trim().toLowerCase();
    if (!term) return list;
    const digits = term.replace(/\D/g, "");
    return list.filter((row) => row.name.toLowerCase().includes(term) || (digits && row.phone.includes(digits)));
  }, [rows, filter, query]);

  return (
    <div className="space-y-4 animate-rise">
      <div>
        <h1 className="text-4xl">Clientes</h1>
        <p className="text-sm text-muted">{rows.length} clientes cadastrados.</p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtro de clientes">
        {FILTERS.filter((item) => item.id !== "fidelidade" || loyaltyOn).map((item) => (
          <Button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            variant={filter === item.id ? "primary" : "outline"}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>
      <Input placeholder="Buscar por nome ou telefone" value={query} onChange={(event) => setQuery(event.target.value)} />
      {status && <p className="text-sm text-blue" role="status">{status}</p>}

      {visible.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Nenhum cliente neste filtro.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((row) => (
            <li key={row.id} className="space-y-2 rounded-xl border border-line bg-surface p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-ink">{row.name}</p>
                  <p className="text-sm text-muted">{formatPhone(row.phone)}</p>
                </div>
                <p className="font-display text-2xl text-blue">{formatBRL(row.spentCents)}</p>
              </div>
              <p className="text-sm text-ink">
                {row.visits} {row.visits === 1 ? "visita" : "visitas"}
                {" · "}
                {row.lastVisitISO ? `última em ${formatShortDate(row.lastVisitISO)} (${row.daysAway === 0 ? "hoje" : `há ${row.daysAway} ${row.daysAway === 1 ? "dia" : "dias"}`})` : "nunca veio"}
                {row.noShows > 0 && <span className="text-red">{` · ${row.noShows} ${row.noShows === 1 ? "falta" : "faltas"}`}</span>}
              </p>
              <p className="text-sm text-muted">
                {row.nextISO ? `Próximo horário: ${formatShortDate(row.nextISO)}` : "Sem horário marcado"}
                {row.planName && ` · Plano: ${row.planName}`}
                {row.loyalty && ` · Fidelidade: ${row.loyalty.stamps}/${row.loyalty.goal}`}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <a href={whatsappHref(row.phone, message(filter, row, shopName))} target="_blank" rel="noreferrer">WhatsApp</a>
                </Button>
                {row.loyalty?.rewardReady && (
                  <Button
                    type="button"
                    variant="success"
                    onClick={async () => {
                      const result = await redeemLoyaltyAction(row.id);
                      setStatus(result.ok ? `Prêmio de ${row.name} resgatado. O cartão recomeçou.` : result.error);
                      if (result.ok) router.refresh();
                    }}
                  >
                    Resgatar prêmio
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
