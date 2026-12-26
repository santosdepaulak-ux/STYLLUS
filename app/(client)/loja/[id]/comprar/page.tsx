import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/money";
import { whatsappHref } from "@/lib/phone";
import { requireShopProduct } from "@/lib/shop";
import { cardPurchaseMessage } from "@/lib/shop-message";

export default async function BuyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await requireShopProduct(id);
  const shopWhatsApp = process.env.NEXT_PUBLIC_SHOP_WHATSAPP ?? "5544999990001";
  const cardHref = whatsappHref(shopWhatsApp, cardPurchaseMessage(product.name));

  return (
    <div className="space-y-4 animate-rise">
      <div>
        <h1 className="text-4xl">Comprar</h1>
        <p className="text-sm text-muted">Escolha a forma de pagamento.</p>
      </div>
      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.imageUrl} alt={product.name} className="h-44 w-full object-cover" />
        <div className="space-y-1 p-4">
          <h2 className="text-2xl">{product.name}</h2>
          <p className="font-display text-3xl text-blue">{formatBRL(product.priceCents)}</p>
        </div>
      </section>
      {product.stock > 0 ? (
        <div className="grid gap-3">
          <Button asChild>
            <a href={cardHref} target="_blank" rel="noreferrer">Cartão</a>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/loja/${product.id}/pix`}>Pix</Link>
          </Button>
        </div>
      ) : (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Este produto está esgotado.</p>
      )}
      <Button asChild variant="ghost">
        <Link href="/loja">Voltar à loja</Link>
      </Button>
    </div>
  );
}
