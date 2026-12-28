import type { AppointmentStatus } from "@prisma/client";
import { isSlotStarted } from "@/lib/datetime";

export const ATTENDANCE_STATUSES = ["SCHEDULED", "DONE", "NO_SHOW"] as const;

export function canMarkAttendance(status: AppointmentStatus, dateISO: string, startMin: number, now: Date = new Date()): boolean {
  return (ATTENDANCE_STATUSES as readonly string[]).includes(status) && isSlotStarted(dateISO, startMin, now);
}

export function needsAttendance(status: AppointmentStatus, dateISO: string, endMin: number, now: Date = new Date()): boolean {
  return status === "SCHEDULED" && isSlotStarted(dateISO, endMin, now);
}
