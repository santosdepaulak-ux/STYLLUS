import Link from "next/link";
import { PixKey } from "@/components/client/pix-key";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/money";
import { whatsappHref } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { requireShopProduct } from "@/lib/shop";
import { pixPaidMessage } from "@/lib/shop-message";

export default async function PixPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await requireShopProduct(id);
  const settings = await prisma.setting.findUnique({ where: { id: 1 } });
  const pixKey = settings?.pixKey?.trim() ?? "";
  const shopWhatsApp = process.env.NEXT_PUBLIC_SHOP_WHATSAPP ?? "5544999990001";
  const paidHref = whatsappHref(shopWhatsApp, pixPaidMessage(product.name));

  return (
    <div className="space-y-4 animate-rise">
      <div>
        <h1 className="text-4xl">Pix</h1>
        <p className="text-sm text-muted">Pague {product.name} com a chave abaixo.</p>
      </div>
      <section className="rounded-xl border border-line bg-surface p-4">
        <p className="text-sm text-muted">Valor</p>
        <p className="font-display text-3xl text-blue">{formatBRL(product.priceCents)}</p>
      </section>
      {pixKey ? (
        <>
          <PixKey value={pixKey} />
          <Button asChild className="w-full">
            <a href={paidHref} target="_blank" rel="noreferrer">Já paguei</a>
          </Button>
        </>
      ) : (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          A chave Pix ainda não foi cadastrada. Fale com a barbearia.
        </p>
      )}
      <Button asChild variant="ghost">
        <Link href={`/loja/${product.id}/comprar`}>Voltar</Link>
      </Button>
    </div>
  );
}
