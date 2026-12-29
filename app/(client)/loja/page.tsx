import { shopPath } from "@/lib/tenant";
import Link from "@/components/tenant/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PaymentBadge, paymentMethodLabel } from "@/components/ui/payment-badge";
import { formatShortDate, todayISO } from "@/lib/datetime";
import { getFeatures } from "@/lib/features";
import { formatBRL } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ esgotado?: string }> }) {
  const params = await searchParams;
  const user = await requireUser();
  if (!user) redirect(await shopPath("/entrar"));
  if (user.role === "ADMIN") redirect(await shopPath("/admin/loja"));

  const features = await getFeatures();
  if (!features.shop) redirect(await shopPath(features.profile ? "/perfil" : "/agendar"));

  const [products, orders] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.shopOrder.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div className="space-y-4 animate-rise">
      <div>
        <h1 className="text-4xl">Loja</h1>
        <p className="text-sm text-muted">Produtos disponíveis na barbearia.</p>
      </div>
      {params.esgotado && (
        <p className="rounded-xl border border-red/40 bg-red/10 p-3 text-sm text-red" role="alert">Esse produto acabou de esgotar.</p>
      )}
      {orders.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-2xl">Minhas compras</h2>
          <ul className="space-y-2">
            {orders.map((order) => (
              <li key={order.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3">
                <div>
                  <p className="text-ink">{order.productName}</p>
                  <p className="text-sm text-muted">
                    {formatBRL(order.priceCents)} · {paymentMethodLabel(order.paymentMethod)} · {formatShortDate(todayISO(order.createdAt))}
                  </p>
                </div>
                <PaymentBadge status={order.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {products.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Nenhum produto disponível agora.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {products.map((product) => (
            <li key={product.id} className="overflow-hidden rounded-xl border border-line bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.imageUrl} alt={product.name} className="h-44 w-full object-cover" />
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-2xl">{product.name}</h2>
                  <p className="font-display text-3xl text-blue">{formatBRL(product.priceCents)}</p>
                </div>
                <p className="text-sm text-muted">{product.description}</p>
                <p className="text-sm text-ink">{product.stock > 0 ? `Estoque: ${product.stock}` : "Esgotado"}</p>
                {product.stock > 0 ? (
                  <Button asChild className="w-full">
                    <Link href={`/loja/${product.id}/comprar`}>Comprar</Link>
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
