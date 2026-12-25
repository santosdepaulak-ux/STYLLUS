import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { requireAdmin } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  if (!admin) redirect("/perfil");
  return <AppShell role="ADMIN">{children}</AppShell>;
}
