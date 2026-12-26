import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getFeatures } from "@/lib/features";
import { formatBRL } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ShopPage() {
  const user = await requireUser();
  if (!user) redirect("/entrar");
  if (user.role === "ADMIN") redirect("/admin/loja");

  const features = await getFeatures();
  if (!features.shop) redirect(features.profile ? "/perfil" : "/agendar");

  const products = await prisma.product.findMany({
    where: { active: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-4 animate-rise">
      <div>
        <h1 className="text-4xl">Loja</h1>
        <p className="text-sm text-muted">Produtos disponíveis na barbearia.</p>
      </div>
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
