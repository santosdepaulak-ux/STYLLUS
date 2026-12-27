export type SlotState = "livre" | "passado" | "bloqueado" | "folga" | "aguardando" | "aceito" | "ocupado";

export type SlotAppointment = {
  startMin: number;
  endMin: number;
  status: string;
  userId: string;
};

export function clientSlotState({
  startMin,
  started,
  blocked,
  appointments,
  viewerId,
}: {
  startMin: number;
  started: boolean;
  blocked: boolean;
  appointments: SlotAppointment[];
  viewerId?: string;
}): SlotState {
  if (blocked) return "bloqueado";
  const covering = appointments.filter((item) => item.startMin <= startMin && startMin < item.endMin);
  const own = covering.find((item) => item.userId === viewerId);
  if (own) return own.status === "PENDING" ? "aguardando" : "aceito";
  if (covering.length > 0) return "ocupado";
  if (started) return "passado";
  return "livre";
}

export function adminSlotState({
  dayOff,
  blocked,
  status,
}: {
  dayOff: boolean;
  blocked: boolean;
  status?: string | null;
}): SlotState {
  if (status === "PENDING") return "aguardando";
  if (status === "SCHEDULED" || status === "DONE") return "aceito";
  if (dayOff) return "folga";
  if (blocked) return "bloqueado";
  return "livre";
}

export const SLOT_BORDER: Record<SlotState, string> = {
  livre: "border-line",
  passado: "border-line",
  bloqueado: "border-2 border-red",
  folga: "border-2 border-red",
  aguardando: "border-2 border-warning",
  aceito: "border-2 border-success",
  ocupado: "border-2 border-muted/40 bg-surface-2",
};

export const SLOT_LABEL: Record<SlotState, string> = {
  livre: "",
  passado: "",
  bloqueado: "Bloqueado",
  folga: "Folga",
  aguardando: "Aguardando",
  aceito: "Aceito",
  ocupado: "Ocupado",
};
