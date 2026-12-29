import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { ClientsBoard } from "@/components/admin/clients-board";
import { requireAdmin } from "@/lib/session";
import { getClientReport } from "@/server/queries/clients";

export default async function AdminClientsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect(await shopPath("/perfil"));
  const rows = await getClientReport();
  return <ClientsBoard rows={rows} />;
}
