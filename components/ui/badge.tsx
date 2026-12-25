import { cn } from "@/lib/utils";
import type { AppointmentStatus } from "@prisma/client";
import { statusLabel } from "@/lib/status";

const styles: Record<AppointmentStatus, string> = {
  PENDING: "border-gold/40 bg-gold/10 text-gold-light",
  SCHEDULED: "border-gold/40 bg-gold/10 text-gold-light",
  DONE: "border-success/40 bg-success/10 text-success",
  CANCELED: "border-danger/40 bg-danger/10 text-danger",
  NO_SHOW: "border-line bg-surface-2 text-muted",
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span className={cn("rounded-full border px-2 py-0.5 text-xs", styles[status])}>
      {statusLabel(status)}
    </span>
  );
}
