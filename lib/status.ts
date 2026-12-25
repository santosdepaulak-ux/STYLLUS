import type { AppointmentStatus } from "@prisma/client";

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  PENDING: "Aguardando",
  SCHEDULED: "Agendado",
  DONE: "Concluído",
  CANCELED: "Cancelado",
  NO_SHOW: "Não compareceu",
};

export function statusLabel(status: AppointmentStatus): string {
  return STATUS_LABEL[status];
}
