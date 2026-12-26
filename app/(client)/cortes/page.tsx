import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CutsBrowser } from "@/components/client/cuts-browser";
import { Skeleton } from "@/components/ui/skeleton";
import { getFeatures } from "@/lib/features";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function CutsPage() {
  const user = await requireUser();
  if (!user) redirect("/entrar");
  if (user.role === "ADMIN") redirect("/admin/cortes");
  const features = await getFeatures();
  if (!features.catalog) redirect(features.profile ? "/perfil" : "/agendar");
  const cuts = await prisma.haircut.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <CutsBrowser
        cuts={cuts.map((cut) => ({
          id: cut.id,
          name: cut.name,
          hairType: cut.hairType,
          size: cut.size,
          imageUrl: cut.imageUrl,
          fallbackUrl: cut.fallbackUrl,
          description: cut.description,
        }))}
      />
    </Suspense>
  );
}
