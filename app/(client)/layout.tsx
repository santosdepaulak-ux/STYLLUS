import { redirect } from "next/navigation";
import { CancelNotice } from "@/components/client/cancel-notice";
import { AppShell } from "@/components/layout/app-shell";
import { toISODate } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user) redirect("/entrar");
  const pendingCount = user.role === "ADMIN"
    ? await prisma.appointment.count({ where: { status: "PENDING" } })
    : 0;
  const cancelNotice = user.role === "CLIENT"
    ? await prisma.appointment.findFirst({
        where: {
          userId: user.id,
          status: "CANCELED",
          cancelNoticeSeenAt: null,
          cancelReason: { not: null },
        },
        orderBy: { updatedAt: "desc" },
      })
    : null;
  const reason = cancelNotice?.cancelReason?.trim() ?? "";

  return (
    <AppShell role={user.role} pendingCount={pendingCount}>
      {cancelNotice && reason ? (
        <CancelNotice
          appointmentId={cancelNotice.id}
          dateISO={toISODate(cancelNotice.date)}
          startMin={cancelNotice.startMin}
          reason={reason}
        />
      ) : null}
      {children}
    </AppShell>
  );
}
