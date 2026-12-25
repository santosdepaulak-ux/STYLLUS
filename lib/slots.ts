export function generateDaySlots(openMin: number, closeMin: number, slotMin: number): number[] {
  if (slotMin <= 0 || closeMin <= openMin) return [];
  const slots: number[] = [];
  for (let start = openMin; start + slotMin <= closeMin; start += slotMin) {
    slots.push(start);
  }
  return slots;
}

export function parseClosedWeekdays(value: string): number[] {
  if (!value.trim()) return [];
  return value
    .split(",")
    .map((part) => Number(part.trim()))
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
}

export function isClosedWeekday(isoWeekday: number, closedWeekdays: string): boolean {
  return parseClosedWeekdays(closedWeekdays).includes(isoWeekday);
}

export function slotKey(isoDate: string, startMin: number): string {
  return `${isoDate}:${startMin}`;
}

export const OCCUPYING_STATUSES = ["PENDING", "SCHEDULED", "DONE"] as const;
