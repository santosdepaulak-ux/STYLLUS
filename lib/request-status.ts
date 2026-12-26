export type RequestTone = "accepted" | "waiting" | "refused";

export type RequestStatus = {
  label: "ACEITO" | "AGUARDANDO" | "RECUSADO";
  tone: RequestTone;
  dateISO: string;
  startMin: number;
  serviceName: string;
  reason: string | null;
};

export type RequestAppointment = {
  status: string;
  dateISO: string;
  startMin: number;
  serviceName: string;
  cancelReason: string | null;
  updatedAt: string;
};

export function pickRequestStatus(
  appointments: RequestAppointment[],
  todayISO: string,
): RequestStatus | null {
  const open = appointments
    .filter((item) => (item.status === "PENDING" || item.status === "SCHEDULED") && item.dateISO >= todayISO)
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO) || a.startMin - b.startMin);

  const pending = open.find((item) => item.status === "PENDING");
  if (pending) {
    return {
      label: "AGUARDANDO",
      tone: "waiting",
      dateISO: pending.dateISO,
      startMin: pending.startMin,
      serviceName: pending.serviceName,
      reason: null,
    };
  }

  const accepted = open.find((item) => item.status === "SCHEDULED");
  if (accepted) {
    return {
      label: "ACEITO",
      tone: "accepted",
      dateISO: accepted.dateISO,
      startMin: accepted.startMin,
      serviceName: accepted.serviceName,
      reason: null,
    };
  }

  const refused = appointments
    .filter((item) => item.status === "CANCELED")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  if (!refused) return null;

  return {
    label: "RECUSADO",
    tone: "refused",
    dateISO: refused.dateISO,
    startMin: refused.startMin,
    serviceName: refused.serviceName,
    reason: refused.cancelReason?.trim() || null,
  };
}
