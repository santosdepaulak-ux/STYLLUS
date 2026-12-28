import { prisma } from "@/lib/prisma";
import { formatMinutes, formatShortDate, toISODate } from "@/lib/datetime";
import { getFeatures } from "@/lib/features";

type AppointmentNotice = {
  userId: string;
  date: Date;
  startMin: number;
  user: { name: string };
};

function when(appointment: AppointmentNotice) {
  return `${formatShortDate(toISODate(appointment.date))} às ${formatMinutes(appointment.startMin)}`;
}

export async function notifyAdmins(title: string, body: string, href: string) {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  if (admins.length === 0) return;
  await prisma.notification.createMany({
    data: admins.map((admin) => ({ userId: admin.id, title, body, href })),
  });
}

export async function notifyAdminsOfRequest(appointment: AppointmentNotice) {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  if (admins.length === 0) return;
  await prisma.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      title: "Novo pedido",
      body: `${appointment.user.name} pediu horário para ${when(appointment)}.`,
      href: "/admin/pedidos",
    })),
  });
}

export async function notifyClientOfDecision(
  appointment: AppointmentNotice,
  decision: "accepted" | "canceled",
  wasPending: boolean,
  reason?: string,
) {
  const accepted = decision === "accepted";
  const motive = reason?.trim() ? ` Motivo: ${reason.trim()}` : "";
  const features = await getFeatures();
  await prisma.notification.create({
    data: {
      userId: appointment.userId,
      title: accepted ? "Pedido aceito" : wasPending ? "Pedido recusado" : "Horário cancelado",
      body: accepted
        ? `Seu pedido para ${when(appointment)} foi aceito.`
        : wasPending
          ? `Seu pedido para ${when(appointment)} foi recusado.${motive}`
          : `Seu horário de ${when(appointment)} foi cancelado.${motive}`,
      href: features.profile ? "/perfil" : "/agendar",
    },
  });
}
