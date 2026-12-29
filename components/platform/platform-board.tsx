"use client";

import type { PlatformSetting } from "@prisma/client";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { InstallAppButton } from "@/components/layout/install-app-button";
import { PlatformLogo } from "@/components/platform/platform-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatBRL, parseBRLToCents } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import { platformCSV, type Activity } from "@/lib/platform-metrics";
import { DEFAULT_SHOP_ID } from "@/lib/shop-path";
import type { ShopAccess } from "@/lib/tenant";
import { cn, type ActionResult } from "@/lib/utils";
import {
  deleteShopAction,
  manageShopAction,
  platformLoginAction,
  platformLogoutAction,
  recordPaymentAction,
  resetOwnerPinAction,
  savePlatformSettingsAction,
  undoPaymentAction,
  updateShopAccountAction,
} from "@/server/actions/platform";
import type { PlatformShop } from "@/server/queries/platform";

const ACCESS: Record<ShopAccess, { text: string; className: string }> = {
  trial: { text: "Em teste", className: "border-warning bg-warning/10 text-ink" },
  active: { text: "Ativa", className: "border-success/50 bg-success/10 text-success" },
  expired: { text: "Vencida", className: "border-danger/50 bg-danger/10 text-danger" },
  suspended: { text: "Suspensa", className: "border-danger/50 bg-danger/10 text-danger" },
};

const ACTIVITY: Record<Activity, { text: string; dot: string }> = {
  active: { text: "Com movimento", dot: "bg-success" },
  slow: { text: "Movimento baixo", dot: "bg-warning" },
  idle: { text: "Sem movimento", dot: "bg-danger" },
  new: { text: "Recém-criada", dot: "bg-blue" },
};

const toInput = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
function toCents(value: string): number | null {
  const cleaned = value.trim().replace(/^R\$\s*/i, "");
  if (!cleaned || /^0+([.,]0{1,2})?$/.test(cleaned)) return 0;
  return parseBRLToCents(value);
}

function Kpi({ title, value, note, tone }: { title: string; value: string; note?: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</p>
      <p className={cn("mt-1 font-display text-3xl", tone)}>{value}</p>
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-surface-2 px-3 py-2">
      <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
      <p className={cn("truncate text-sm font-semibold text-ink", tone)}>{value}</p>
    </div>
  );
}

export function PlatformLogin({ configured }: { configured: boolean }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  return (
    <form
      className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-sm"
      onSubmit={async (event) => {
        event.preventDefault();
        setLoading(true);
        const result = await platformLoginAction(password);
        if (!result.ok) {
          setLoading(false);
          setError(result.error);
          return;
        }
        window.location.assign("/plataforma");
      }}
    >
      <h1 className="flex justify-center pb-2"><PlatformLogo variant="vertical" className="w-60" /></h1>
      {configured ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="platform-password">Senha de administrador</Label>
            <Input id="platform-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>Entrar</Button>
        </>
      ) : (
        <p className="text-sm text-muted">
          Defina a variável <code>PLATFORM_ADMIN_PASSWORD</code> com pelo menos 8 caracteres nas configurações da hospedagem para liberar este painel.
        </p>
      )}
    </form>
  );
}

function ShopCard({ shop, monthTitle }: { shop: PlatformShop; monthTitle: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [amount, setAmount] = useState<string | null>(null);
  const [days, setDays] = useState("30");
  const [fee, setFee] = useState(shop.customFee ? toInput(shop.feeCents) : "");
  const [notes, setNotes] = useState(shop.notes);
  const [confirm, setConfirm] = useState("");

  async function run(task: () => Promise<ActionResult<unknown>>, success: string) {
    setBusy(true);
    setMessage("");
    const result = await task();
    setBusy(false);
    setMessage(result.ok ? success : result.error);
    if (result.ok) router.refresh();
  }

  const activity = ACTIVITY[shop.activity];
  const expiring = shop.daysLeft !== null && shop.daysLeft > 0 && shop.daysLeft <= 5 && (shop.access === "active" || shop.access === "trial");

  return (
    <li className="overflow-hidden rounded-xl border border-line bg-surface" aria-label={shop.name}>
      <div className="h-1.5" style={{ background: `linear-gradient(90deg, ${shop.brandColor} 65%, ${shop.accentColor} 65%)` }} aria-hidden />
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {shop.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shop.logoUrl} alt="" className="size-11 shrink-0 rounded-lg object-contain" />
            ) : (
              <span className="grid size-11 shrink-0 place-items-center rounded-lg font-display text-xl text-white" style={{ background: shop.brandColor }} aria-hidden>
                {shop.name.charAt(0)}
              </span>
            )}
            <div className="min-w-0">
              <h2 className="text-2xl leading-none">{shop.name}</h2>
              <p className="mt-1 text-xs text-muted">
                <a className="text-blue" href={`/${shop.slug}`} target="_blank" rel="noreferrer">/{shop.slug}</a>
                {" · "}{shop.ownerName}{shop.ownerPhone && ` · ${shop.ownerPhone}`}{shop.city && ` · ${shop.city}`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1">
              <span className={cn("size-2 rounded-full", activity.dot)} aria-hidden />{activity.text}
            </span>
            <span className={cn("rounded-full border px-2.5 py-1", ACCESS[shop.access].className)}>{ACCESS[shop.access].text}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Faturamento" value={formatBRL(shop.revenueCents)} />
          <Stat label="Despesas" value={formatBRL(shop.expensesCents)} />
          <Stat label="Lucro" value={formatBRL(shop.profitCents)} tone={shop.profitCents < 0 ? "text-danger" : "text-success"} />
          <Stat label="Agendamentos" value={shop.bookingsMonth} />
          <Stat label="Clientes" value={`${shop.clients}${shop.newClients ? ` (+${shop.newClients})` : ""}`} />
          <Stat
            label="Último movimento"
            value={shop.lastActivityDays === null ? "Nenhum" : shop.lastActivityDays === 0 ? "Hoje" : `${shop.lastActivityDays} d atrás`}
          />
        </div>

        <p className="text-xs text-muted">
          <span className={expiring ? "font-semibold text-danger" : undefined}>
            {shop.until ? `Acesso até ${shop.until}` : "Sem data de vencimento"}
            {shop.daysLeft !== null && shop.daysLeft > 0 ? ` (${shop.daysLeft} ${shop.daysLeft === 1 ? "dia" : "dias"})` : ""}
          </span>
          {" · "}{!shop.until ? "Sem cobrança" : `Mensalidade ${shop.feeCents ? formatBRL(shop.feeCents) : "não definida"}`}
          {shop.lastPaid && ` · último pagamento em ${shop.lastPaid}`}
        </p>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" aria-expanded={open} onClick={() => setOpen((value) => !value)}>{open ? "Fechar detalhes" : "Ver detalhes"}</Button>
          {(shop.access === "expired" || expiring) && shop.billingWhatsapp && (
            <Button asChild><a href={shop.billingWhatsapp} target="_blank" rel="noreferrer">Cobrar no WhatsApp</a></Button>
          )}
          {shop.whatsapp && <Button asChild variant="ghost"><a href={shop.whatsapp} target="_blank" rel="noreferrer">WhatsApp do dono</a></Button>}
        </div>

        {open && (
          <div className="space-y-5 border-t border-line pt-4">
            <div>
              <h3 className="text-xl">Resultado de {monthTitle}</h3>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label="Serviços" value={formatBRL(shop.servicesCents)} />
                <Stat label="Loja" value={formatBRL(shop.storeCents)} />
                <Stat label="Planos" value={formatBRL(shop.plansCents)} />
                <Stat label="A receber" value={formatBRL(shop.expectedCents)} />
                <Stat label="Atendimentos pagos" value={shop.doneCount} />
                <Stat label="Faltas" value={shop.noShows} />
                <Stat label="Lucro vs. mês anterior" value={shop.profitChange === null ? "Sem base" : `${shop.profitChange > 0 ? "+" : ""}${shop.profitChange}%`} />
                <Stat label="Ticket médio" value={shop.doneCount ? formatBRL(Math.round(shop.servicesCents / shop.doneCount)) : "—"} />
              </div>
            </div>
            <div>
              <h3 className="text-xl">Uso do sistema</h3>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label="Pedidos em 7 dias" value={shop.bookingsLast7} />
                <Stat label="Próximos 30 dias" value={shop.upcoming} />
                <Stat label="Aguardando aprovação" value={shop.pending} />
                <Stat label="Cadastrada em" value={shop.createdAt} />
              </div>
              <p className="mt-2 text-xs text-muted">Recursos em uso: {shop.features.join(", ")}</p>
            </div>

            <div>
              <h3 className="text-xl">Assinatura</h3>
              <form
                className="mt-2 flex flex-wrap items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const amountCents = toCents(amount ?? toInput(shop.feeCents));
                  if (amountCents === null) return setMessage("Informe um valor válido.");
                  void run(() => recordPaymentAction({ id: shop.id, amountCents, days: Number(days) }), "Pagamento registrado.");
                }}
              >
                <div className="w-32 space-y-1">
                  <Label htmlFor={`amount-${shop.id}`}>Valor recebido</Label>
                  <Input id={`amount-${shop.id}`} inputMode="decimal" value={amount ?? toInput(shop.feeCents)} onChange={(event) => setAmount(event.target.value)} />
                </div>
                <div className="w-24 space-y-1">
                  <Label htmlFor={`days-${shop.id}`}>Dias</Label>
                  <Input id={`days-${shop.id}`} inputMode="numeric" value={days} onChange={(event) => setDays(event.target.value.replace(/\D/g, "").slice(0, 3))} />
                </div>
                <Button type="submit" variant="success" disabled={busy}>Registrar mensalidade</Button>
              </form>
              <div className="mt-3 flex flex-wrap gap-2">
                {shop.until && (
                  <Button variant="outline" disabled={busy} onClick={() => run(() => manageShopAction({ id: shop.id, action: "trial" }), "Mais 7 dias liberados.")}>Dar +7 dias grátis</Button>
                )}
                {shop.access === "suspended" ? (
                  <Button variant="outline" disabled={busy} onClick={() => run(() => manageShopAction({ id: shop.id, action: "reactivate" }), "Barbearia reativada.")}>Reativar</Button>
                ) : (
                  <Button variant="outline" className="border-danger text-danger" disabled={busy} onClick={() => run(() => manageShopAction({ id: shop.id, action: "suspend" }), "Barbearia suspensa.")}>Suspender</Button>
                )}
                {shop.until && (
                  <Button variant="ghost" disabled={busy} onClick={() => run(() => manageShopAction({ id: shop.id, action: "unlimited" }), "Acesso liberado sem vencimento.")}>Liberar sem vencimento</Button>
                )}
                {shop.billingWhatsapp && <Button asChild variant="ghost"><a href={shop.billingWhatsapp} target="_blank" rel="noreferrer">Enviar lembrete de pagamento</a></Button>}
              </div>
            </div>

            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                const monthlyFeeCents = fee.trim() ? toCents(fee) : null;
                if (fee.trim() && monthlyFeeCents === null) return setMessage("Informe uma mensalidade válida.");
                void run(() => updateShopAccountAction({ id: shop.id, monthlyFeeCents, notes }), "Dados da conta salvos.");
              }}
            >
              <h3 className="text-xl">Conta</h3>
              <div className="max-w-48 space-y-1">
                <Label htmlFor={`fee-${shop.id}`}>Mensalidade personalizada</Label>
                <Input id={`fee-${shop.id}`} inputMode="decimal" placeholder="Usar o valor padrão" value={fee} onChange={(event) => setFee(event.target.value)} />
              </div>
              <Label htmlFor={`notes-${shop.id}`}>Suas anotações (só você vê)</Label>
              <Textarea id={`notes-${shop.id}`} maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} />
              <Button type="submit" variant="outline" disabled={busy}>Salvar conta</Button>
            </form>

            <div className="space-y-2">
              <h3 className="text-xl">Suporte</h3>
              <Button
                variant="outline"
                disabled={busy}
                onClick={async () => {
                  if (!window.confirm(`Gerar um novo PIN para o dono da ${shop.name}? O PIN atual deixa de funcionar.`)) return;
                  setBusy(true);
                  const result = await resetOwnerPinAction(shop.id);
                  setBusy(false);
                  setMessage(result.ok ? `Novo PIN do dono (${formatPhone(result.data.phone)}): ${result.data.pin}` : result.error);
                }}
              >
                Gerar novo PIN do dono
              </Button>
              {shop.id !== DEFAULT_SHOP_ID && (
                <details className="rounded-lg border border-danger/40 p-3">
                  <summary className="cursor-pointer text-sm font-medium text-danger">Excluir esta barbearia</summary>
                  <p className="mt-2 text-sm text-muted">Isso apaga para sempre todos os dados dela. Digite <strong>{shop.slug}</strong> para confirmar.</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Input aria-label="Confirmar link da barbearia" className="max-w-64" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
                    <Button variant="danger" disabled={busy || confirm !== shop.slug} onClick={() => run(() => deleteShopAction({ id: shop.id, confirm }), "Barbearia excluída.")}>Excluir definitivamente</Button>
                  </div>
                </details>
              )}
            </div>
            {message && <p className="rounded-lg bg-surface-2 px-3 py-2 text-sm font-medium" role="status">{message}</p>}
          </div>
        )}
      </div>
    </li>
  );
}

function SettingsForm({ settings }: { settings: PlatformSetting }) {
  const router = useRouter();
  const [fee, setFee] = useState(toInput(settings.defaultFeeCents));
  const [cost, setCost] = useState(toInput(settings.monthlyCostCents));
  const [trialDays, setTrialDays] = useState(String(settings.trialDays));
  const [signupsOpen, setSignupsOpen] = useState(settings.signupsOpen);
  const [announcement, setAnnouncement] = useState(settings.announcement);
  const [message, setMessage] = useState("");

  return (
    <form
      className="max-w-xl space-y-4 rounded-xl border border-line p-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const defaultFeeCents = toCents(fee);
        const monthlyCostCents = toCents(cost);
        if (defaultFeeCents === null || monthlyCostCents === null) return setMessage("Informe valores válidos, como 49,90.");
        const result = await savePlatformSettingsAction({ defaultFeeCents, monthlyCostCents, trialDays: Number(trialDays), signupsOpen, announcement });
        setMessage(result.ok ? "Configurações salvas." : result.error);
        if (result.ok) router.refresh();
      }}
    >
      <h2 className="text-2xl">Configurações da plataforma</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="default-fee">Mensalidade padrão</Label>
          <Input id="default-fee" inputMode="decimal" value={fee} onChange={(event) => setFee(event.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="monthly-cost">Seus custos por mês</Label>
          <Input id="monthly-cost" inputMode="decimal" value={cost} onChange={(event) => setCost(event.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="trial-days">Dias de teste</Label>
          <Input id="trial-days" inputMode="numeric" value={trialDays} onChange={(event) => setTrialDays(event.target.value.replace(/\D/g, "").slice(0, 2))} />
        </div>
      </div>
      <p className="text-xs text-muted">Custos incluem hospedagem, domínio e outras despesas fixas.</p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4" checked={signupsOpen} onChange={(event) => setSignupsOpen(event.target.checked)} />
        Permitir que novas barbearias se cadastrem sozinhas
      </label>
      <div className="space-y-1">
        <Label htmlFor="announcement">Aviso para todos os donos</Label>
        <Textarea id="announcement" maxLength={280} placeholder="Deixe em branco para não mostrar aviso." value={announcement} onChange={(event) => setAnnouncement(event.target.value)} />
      </div>
      <Button type="submit">Salvar configurações</Button>
      {message && <p className="text-sm" role="status">{message}</p>}
    </form>
  );
}

type Filter = "all" | ShopAccess | "blocked" | "idle" | "expiring";
type Sort = "recent" | "profit" | "revenue" | "bookings" | "due" | "name";

const FILTERS: { id: Filter; label: string; test: (shop: PlatformShop) => boolean }[] = [
  { id: "all", label: "Todas", test: () => true },
  { id: "active", label: "Ativas", test: (s) => s.access === "active" },
  { id: "trial", label: "Em teste", test: (s) => s.access === "trial" },
  { id: "expiring", label: "Vencem em 5 dias", test: (s) => (s.access === "active" || s.access === "trial") && s.daysLeft !== null && s.daysLeft <= 5 },
  { id: "blocked", label: "Bloqueadas", test: (s) => s.access === "expired" || s.access === "suspended" },
  { id: "idle", label: "Sem movimento", test: (s) => s.activity === "idle" || s.activity === "slow" },
];

const SORTS: Record<Sort, (a: PlatformShop, b: PlatformShop) => number> = {
  recent: () => 0,
  profit: (a, b) => b.profitCents - a.profitCents,
  revenue: (a, b) => b.revenueCents - a.revenueCents,
  bookings: (a, b) => b.bookingsMonth - a.bookingsMonth,
  due: (a, b) => (a.daysLeft ?? Number.MAX_SAFE_INTEGER) - (b.daysLeft ?? Number.MAX_SAFE_INTEGER),
  name: (a, b) => a.name.localeCompare(b.name, "pt-BR"),
};

export function PlatformBoard({
  settings,
  shops,
  recurringCents,
  receivedCents,
  payments,
  month,
}: {
  settings: PlatformSetting;
  shops: PlatformShop[];
  recurringCents: number;
  receivedCents: number;
  payments: { id: string; shopName: string; amountCents: number; days: number; paidAt: string }[];
  month: { title: string; key: string; previous: string; next: string; current: boolean };
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"shops" | "payments" | "settings">("shops");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  const visible = useMemo(() => {
    const test = FILTERS.find((item) => item.id === filter)!.test;
    const term = query.trim().toLowerCase();
    return shops
      .filter((shop) => test(shop) && (!term || `${shop.name} ${shop.slug} ${shop.ownerName} ${shop.ownerPhone} ${shop.city}`.toLowerCase().includes(term)))
      .sort(SORTS[sort]);
  }, [shops, filter, query, sort]);

  const total = (key: "revenueCents" | "profitCents" | "bookingsMonth" | "clients") => shops.reduce((sum, shop) => sum + shop[key], 0);
  const myProfit = receivedCents - settings.monthlyCostCents;
  const attention = shops.filter((shop) => shop.access === "expired" || ((shop.access === "active" || shop.access === "trial") && shop.daysLeft !== null && shop.daysLeft <= 5));
  const inactive = shops.filter((shop) => (shop.access === "active" || shop.access === "trial") && shop.activity === "idle");

  function exportCSV() {
    const money = (value: number) => (value / 100).toFixed(2).replace(".", ",");
    const csv = platformCSV([
      ["Barbearia", "Link", "Dono", "Telefone", "Situação", "Acesso até", "Mensalidade", "Movimento", "Clientes", "Agendamentos", "Faturamento", "Despesas", "Lucro"],
      ...visible.map((s) => [s.name, `/${s.slug}`, s.ownerName, s.ownerPhone, ACCESS[s.access].text, s.until ?? "", money(s.feeCents), ACTIVITY[s.activity].text, s.clients, s.bookingsMonth, money(s.revenueCents), money(s.expensesCents), money(s.profitCents)]),
    ]);
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `barbearias-${month.key}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0"><PlatformLogo className="w-56 sm:w-72" /></h1>
          <div className="flex shrink-0 items-center gap-2">
            <InstallAppButton />
            <Button variant="outline" onClick={async () => { await platformLogoutAction(); window.location.assign("/plataforma"); }}>Sair</Button>
          </div>
        </div>
        <p className="text-sm text-muted">Acompanhe todas as barbearias, o movimento delas e o seu faturamento.</p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="outline" className="px-2"><Link href={`/plataforma?mes=${month.previous}`} aria-label="Mês anterior"><ChevronLeft className="size-4" /></Link></Button>
        <h2 className="min-w-40 text-center text-2xl">{month.title}</h2>
        <Button asChild variant="outline" className="px-2"><Link href={`/plataforma?mes=${month.next}`} aria-label="Próximo mês"><ChevronRight className="size-4" /></Link></Button>
        {!month.current && <Button asChild variant="ghost"><Link href="/plataforma">Mês atual</Link></Button>}
      </div>

      <section aria-label="Seu negócio" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi title="Recebido no mês" value={formatBRL(receivedCents)} note="Mensalidades registradas" />
        <Kpi title="Seu lucro no mês" value={formatBRL(myProfit)} tone={myProfit < 0 ? "text-danger" : "text-success"} note={`Custos: ${formatBRL(settings.monthlyCostCents)}`} />
        <Kpi title="Receita mensal fixa" value={formatBRL(recurringCents)} note="Assinaturas ativas" />
        <Kpi title="Barbearias" value={String(shops.length)} note={`${shops.filter((s) => s.access === "active").length} ativas · ${shops.filter((s) => s.access === "trial").length} em teste`} />
      </section>
      <section aria-label="Movimento das barbearias" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi title="Faturado pelas barbearias" value={formatBRL(total("revenueCents"))} />
        <Kpi title="Lucro das barbearias" value={formatBRL(total("profitCents"))} />
        <Kpi title="Agendamentos" value={String(total("bookingsMonth"))} note="No mês escolhido" />
        <Kpi title="Clientes cadastrados" value={String(total("clients"))} note={`${shops.filter((s) => s.activity === "active").length} barbearias com movimento`} />
      </section>

      {(attention.length > 0 || inactive.length > 0) && (
        <section className="rounded-xl border border-warning/60 bg-warning/10 p-4" aria-label="Precisa de atenção">
          <h2 className="text-xl">Precisa de atenção</h2>
          <ul className="mt-1 space-y-1 text-sm">
            {attention.map((shop) => (
              <li key={`pay-${shop.id}`}>{shop.name}: {shop.access === "expired" ? `acesso vencido em ${shop.until}` : `acesso vence em ${shop.until}`}</li>
            ))}
            {inactive.map((shop) => (
              <li key={`idle-${shop.id}`}>{shop.name}: sem movimento{shop.lastActivity ? ` desde ${shop.lastActivity}` : " desde o cadastro"}</li>
            ))}
          </ul>
        </section>
      )}

      <nav className="flex flex-wrap gap-2 border-b border-line" aria-label="Seções do painel">
        {([["shops", "Barbearias"], ["payments", "Pagamentos"], ["settings", "Configurações"]] as const).map(([id, text]) => (
          <button key={id} type="button" aria-current={tab === id ? "page" : undefined} className={cn("min-h-11 border-b-2 px-3 text-sm font-medium", tab === id ? "border-blue text-blue" : "border-transparent text-muted")} onClick={() => setTab(id)}>{text}</button>
        ))}
      </nav>

      {tab === "shops" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input aria-label="Buscar barbearia" className="min-w-52 flex-1" placeholder="Buscar por nome, link, dono ou cidade" value={query} onChange={(event) => setQuery(event.target.value)} />
            <select aria-label="Ordenar barbearias" className="min-h-11 rounded-xl border border-line bg-surface px-3 text-sm" value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
              <option value="recent">Mais recentes</option>
              <option value="profit">Maior lucro</option>
              <option value="revenue">Maior faturamento</option>
              <option value="bookings">Mais agendamentos</option>
              <option value="due">Vencimento próximo</option>
              <option value="name">Nome</option>
            </select>
            <Button variant="outline" onClick={exportCSV}><Download className="size-4" aria-hidden />Exportar planilha</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((item) => (
              <button key={item.id} type="button" aria-pressed={filter === item.id} className={cn("min-h-9 rounded-full border px-3 text-sm", filter === item.id ? "border-blue bg-blue text-white" : "border-line")} onClick={() => setFilter(item.id)}>
                {item.label} ({shops.filter(item.test).length})
              </button>
            ))}
          </div>
          {visible.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">Nenhuma barbearia encontrada.</p>
          ) : (
            <ul className="space-y-3">
              {visible.map((shop) => <ShopCard key={shop.id} shop={shop} monthTitle={month.title} />)}
            </ul>
          )}
        </section>
      )}

      {tab === "payments" && (
        <section className="space-y-3">
          <h2 className="text-2xl">Últimos pagamentos</h2>
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          {payments.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">Nenhuma mensalidade registrada ainda.</p>
          ) : (
            <ul className="divide-y divide-line rounded-xl border border-line">
              {payments.map((payment) => (
                <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <span><strong>{payment.shopName}</strong> · {payment.paidAt} · {payment.days} dias</span>
                  <span className="flex items-center gap-2">
                    <strong>{formatBRL(payment.amountCents)}</strong>
                    <Button variant="ghost" onClick={async () => {
                      if (!window.confirm("Desfazer este pagamento e retirar os dias liberados?")) return;
                      const result = await undoPaymentAction(payment.id);
                      setError(result.ok ? "" : result.error);
                      router.refresh();
                    }}>Desfazer</Button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === "settings" && <SettingsForm settings={settings} />}
    </main>
  );
}
