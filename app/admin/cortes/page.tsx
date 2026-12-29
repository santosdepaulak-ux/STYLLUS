import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { CatalogBoard } from "@/components/admin/catalog-board";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export default async function AdminCutsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect(await shopPath("/perfil"));
  const features = await getFeatures();
  if (!features.catalog) redirect(await shopPath("/admin/configuracoes"));
  const cuts = await prisma.haircut.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <CatalogBoard
      cuts={cuts.map((cut) => ({
        id: cut.id,
        name: cut.name,
        hairType: cut.hairType,
        size: cut.size,
        imageUrl: cut.imageUrl,
        fallbackUrl: cut.fallbackUrl,
        description: cut.description,
        tags: cut.tags,
        active: cut.active,
        createdAt: cut.createdAt.toISOString(),
      }))}
    />
  );
}
