import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { OrdersBoard } from "@/components/admin/orders-board";
import { ShopBoard } from "@/components/admin/shop-board";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminShopPage() {
  const admin = await requireAdmin();
  if (!admin) redirect(await shopPath("/perfil"));
  const features = await getFeatures();
  if (!features.shop) redirect(await shopPath("/admin/configuracoes"));

  const [products, orders] = await Promise.all([
    prisma.product.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.shopOrder.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { user: true },
    }),
  ]);
  return (
    <div className="space-y-8">
      <OrdersBoard
        orders={orders.map((order) => ({
          id: order.id,
          productName: order.productName,
          priceCents: order.priceCents,
          paymentMethod: order.paymentMethod,
          status: order.status,
          createdAt: order.createdAt.toISOString(),
          clientName: order.user.name,
          clientPhone: order.user.phone,
        }))}
      />
      <ShopBoard
        products={products.map((product) => ({
          id: product.id,
          name: product.name,
          description: product.description,
          priceCents: product.priceCents,
          stock: product.stock,
          imageUrl: product.imageUrl,
          active: product.active,
        }))}
      />
    </div>
  );
}
