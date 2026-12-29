export type Activity = "active" | "slow" | "idle" | "new";

const DAY = 24 * 60 * 60 * 1000;

export function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / DAY);
}

export function activityLevel(input: { createdAt: Date; lastActivityAt: Date | null; bookingsLast7: number }, now: Date = new Date()): Activity {
  if (!input.lastActivityAt) return daysBetween(input.createdAt, now) < 3 ? "new" : "idle";
  const since = daysBetween(input.lastActivityAt, now);
  if (input.bookingsLast7 > 0 || since <= 7) return "active";
  if (since <= 21) return "slow";
  return "idle";
}

export function latestDate(...dates: (Date | null | undefined)[]): Date | null {
  let latest: Date | null = null;
  for (const date of dates) {
    if (date && (!latest || date > latest)) latest = date;
  }
  return latest;
}

export function shopFee(fee: number | null, fallback: number): number {
  return fee ?? fallback;
}

export function platformCSV(rows: (string | number)[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          let value = String(cell);
          if (/^[=+\-@]/.test(value) && !/^-?\d/.test(value)) value = `'${value}`;
          return /[";\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
        })
        .join(";"),
    )
    .join("\n");
}
