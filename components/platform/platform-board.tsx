"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ShopAccess } from "@/lib/tenant";
import { manageShopAction, platformLoginAction, platformLogoutAction } from "@/server/actions/platform";

type ShopRow = {
  id: string;
  slug: string;
  name: string;
  owner: string;
  whatsapp: string | null;
  access: ShopAccess;
  until: string | null;
  lastPaid: string | null;
  clients: number;
  appointments: number;
};

const LABELS: Record<ShopAccess, { text: string; className: string }> = {
  trial: { text: "Em teste", className: "border-warning text-ink" },
  active: { text: "Ativa", className: "border-success text-success" },
  expired: { text: "Vencida", className: "border-danger text-danger" },
  suspended: { text: "Suspensa", className: "border-danger text-danger" },
};

export function PlatformLogin({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  return (
    <form
      className="w-full max-w-sm space-y-4 rounded-2xl border border-line p-6 shadow-sm"
      onSubmit={async (event) => {
        event.preventDefault();
        setLoading(true);
        const result = await platformLoginAction(password);
        setLoading(false);
        if (!result.ok) setError(result.error);
        else router.refresh();
      }}
    >
      <h1 className="text-4xl">Plataforma</h1>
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

export function PlatformBoard({ shops }: { shops: ShopRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function run(id: string, action: "pay" | "suspend" | "reactivate" | "unlimited") {
    setBusy(id);
    const result = await manageShopAction({ id, action });
    setBusy(null);
    setError(result.ok ? "" : result.error);
    router.refresh();
  }

  const count = (access: ShopAccess) => shops.filter((shop) => shop.access === access).length;

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-5xl">Barbearias</h1>
          <p className="text-sm text-muted">
            Total: {shops.length} · Ativas: {count("active")} · Em teste: {count("trial")} · Bloqueadas: {count("expired") + count("suspended")}
          </p>
        </div>
        <Button variant="outline" onClick={async () => { await platformLogoutAction(); router.refresh(); }}>Sair</Button>
      </header>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <ul className="space-y-3">
        {shops.map((shop) => (
          <li key={shop.id} className="space-y-3 rounded-xl border border-line p-4" aria-label={shop.name}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-2xl">{shop.name}</h2>
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${LABELS[shop.access].className}`}>{LABELS[shop.access].text}</span>
            </div>
            <div className="space-y-1 text-sm text-muted">
              <p><a className="text-blue" href={`/${shop.slug}`} target="_blank" rel="noreferrer">/{shop.slug}</a> · {shop.owner}</p>
              <p>{shop.until ? `Acesso até ${shop.until}` : "Sem data de vencimento"}{shop.lastPaid ? ` · último pagamento em ${shop.lastPaid}` : ""}</p>
              <p>Clientes: {shop.clients} · Agendamentos: {shop.appointments}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="success" disabled={busy === shop.id} onClick={() => run(shop.id, "pay")}>Recebi a mensalidade (+30 dias)</Button>
              {shop.access === "suspended" ? (
                <Button variant="outline" disabled={busy === shop.id} onClick={() => run(shop.id, "reactivate")}>Reativar</Button>
              ) : (
                <Button variant="outline" disabled={busy === shop.id} onClick={() => run(shop.id, "suspend")}>Suspender</Button>
              )}
              {shop.until && (
                <Button variant="ghost" disabled={busy === shop.id} onClick={() => run(shop.id, "unlimited")}>Liberar sem vencimento</Button>
              )}
              {shop.whatsapp && (
                <Button asChild variant="ghost"><a href={shop.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a></Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
