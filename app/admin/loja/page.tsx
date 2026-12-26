import { redirect } from "next/navigation";
import { ShopBoard } from "@/components/admin/shop-board";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminShopPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/perfil");
  const features = await getFeatures();
  if (!features.shop) redirect("/admin/configuracoes");

  const products = await prisma.product.findMany({ orderBy: { createdAt: "desc" } });
  return (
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
  );
}
