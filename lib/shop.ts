import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function requireShopProduct(productId: string) {
  const user = await requireUser();
  if (!user) redirect(await shopPath("/entrar"));
  if (user.role === "ADMIN") redirect(await shopPath("/admin/loja"));

  const features = await getFeatures();
  if (!features.shop) redirect(await shopPath(features.profile ? "/perfil" : "/agendar"));

  const product = await prisma.product.findFirst({
    where: { id: productId, active: true },
  });
  if (!product) redirect(await shopPath("/loja"));
  return product;
}
