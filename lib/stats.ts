export type StatAppointment = {
  status: string;
  dateISO: string;
  priceCents: number;
};

export type ProfileStats = {
  cutsMonth: number;
  cutsYear: number;
  spendMonthCents: number;
  spendYearCents: number;
};

export function calculateProfileStats(
  appointments: StatAppointment[],
  todayISO: string,
): ProfileStats {
  const year = todayISO.slice(0, 4);
  const month = todayISO.slice(0, 7);
  const done = appointments.filter((item) => item.status === "DONE");

  const inMonth = done.filter((item) => item.dateISO.startsWith(month));
  const inYear = done.filter((item) => item.dateISO.startsWith(year));

  return {
    cutsMonth: inMonth.length,
    cutsYear: inYear.length,
    spendMonthCents: inMonth.reduce((sum, item) => sum + item.priceCents, 0),
    spendYearCents: inYear.reduce((sum, item) => sum + item.priceCents, 0),
  };
}
