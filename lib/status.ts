import type { AppointmentStatus } from "@prisma/client";

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  PENDING: "Aguardando",
  SCHEDULED: "Agendado",
  DONE: "Pago",
  CANCELED: "Cancelado",
  NO_SHOW: "Falta",
};

export function statusLabel(status: AppointmentStatus): string {
  return STATUS_LABEL[status];
}
