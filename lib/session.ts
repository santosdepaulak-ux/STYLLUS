import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { requestShop, shopIsOpen } from "@/lib/tenant";

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }
  const { shop } = await requestShop();
  if (!shop || !shopIsOpen(shop) || session.user.shopSlug !== shop.slug) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return null;
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}
