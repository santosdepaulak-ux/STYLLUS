import { cn } from "@/lib/utils";
import type { AppointmentStatus } from "@prisma/client";
import { statusLabel } from "@/lib/status";

const styles: Record<AppointmentStatus, string> = {
  PENDING: "border-blue/40 bg-blue/10 text-blue",
  SCHEDULED: "border-ink/20 bg-ink text-white",
  DONE: "border-success/40 bg-success/10 text-success",
  CANCELED: "border-red/40 bg-red/10 text-red",
  NO_SHOW: "border-line bg-surface-2 text-muted",
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span className={cn("rounded-full border px-2 py-0.5 text-xs", styles[status])}>
      {statusLabel(status)}
    </span>
  );
}
