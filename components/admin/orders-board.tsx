"use client";

import { useState } from "react";
import { useRouter } from "@/components/tenant/navigation";
import { Button } from "@/components/ui/button";
import { PaymentBadge, paymentMethodLabel } from "@/components/ui/payment-badge";
import { formatBRL } from "@/lib/money";
import { formatPhone, whatsappHref } from "@/lib/phone";
import { updateOrderStatusAction } from "@/server/actions/shop-orders";

type Order = {
  id: string;
  productName: string;
  priceCents: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  clientName: string;
  clientPhone: string;
};

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function OrdersBoard({ orders }: { orders: Order[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const pending = orders.filter((order) => order.status === "PENDING");
  const others = orders.filter((order) => order.status !== "PENDING");

  async function update(id: string, status: "PAID" | "CANCELED") {
    setBusy(id);
    const result = await updateOrderStatusAction(id, status);
    setBusy(null);
    setMessage(result.ok ? (status === "PAID" ? "Pagamento confirmado." : "Compra cancelada e estoque devolvido.") : result.error);
    if (result.ok) router.refresh();
  }

  function row(order: Order) {
    return (
      <li
        key={order.id}
        className={`space-y-2 rounded-xl border bg-surface p-3 ${order.status === "PENDING" ? "border-2 border-warning" : "border-line"}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-ink">{order.productName} · {formatBRL(order.priceCents)}</p>
            <p className="text-sm text-muted">
              {order.clientName} · {formatPhone(order.clientPhone)} · {paymentMethodLabel(order.paymentMethod)} · {formatDateTime(order.createdAt)}
            </p>
          </div>
          <PaymentBadge status={order.status} />
        </div>
        {order.status === "PENDING" && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="success" disabled={busy === order.id} onClick={() => void update(order.id, "PAID")}>
              Confirmar pagamento
            </Button>
            <Button type="button" variant="ghost" disabled={busy === order.id} onClick={() => void update(order.id, "CANCELED")}>
              Cancelar
            </Button>
            <Button asChild variant="ghost">
              <a href={whatsappHref(order.clientPhone, `Olá, ${order.clientName}! Sobre a sua compra de ${order.productName}.`)} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            </Button>
          </div>
        )}
      </li>
    );
  }

  return (
    <section className="space-y-3 animate-rise">
      <div>
        <h1 className="text-4xl">Pedidos da loja</h1>
        <p className="text-sm text-muted">Confirme o pagamento para a venda entrar nas finanças. Cancelar devolve o produto ao estoque.</p>
      </div>
      {message && <p className="text-sm text-blue" role="status">{message}</p>}
      {orders.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Nenhuma compra ainda.</p>
      ) : (
        <>
          {pending.length > 0 && <ul className="space-y-2">{pending.map(row)}</ul>}
          {others.length > 0 && (
            <details className="rounded-xl border border-line bg-surface p-3">
              <summary className="cursor-pointer text-sm text-muted">Compras respondidas ({others.length})</summary>
              <ul className="mt-3 space-y-2">{others.map(row)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
