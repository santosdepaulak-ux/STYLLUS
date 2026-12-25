import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/session";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user) redirect("/entrar");
  return <AppShell role={user.role}>{children}</AppShell>;
}
