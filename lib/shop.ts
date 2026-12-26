import { redirect } from "next/navigation";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function requireShopProduct(productId: string) {
  const user = await requireUser();
  if (!user) redirect("/entrar");
  if (user.role === "ADMIN") redirect("/admin/loja");

  const features = await getFeatures();
  if (!features.shop) redirect(features.profile ? "/perfil" : "/agendar");

  const product = await prisma.product.findFirst({
    where: { id: productId, active: true },
  });
  if (!product) redirect("/loja");
  return product;
}
