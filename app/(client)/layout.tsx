import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user) redirect("/entrar");
  const pendingCount = user.role === "ADMIN"
    ? await prisma.appointment.count({ where: { status: "PENDING" } })
    : 0;
  return <AppShell role={user.role} pendingCount={pendingCount}>{children}</AppShell>;
}
