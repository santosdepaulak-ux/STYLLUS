import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { FinanceBoard } from "@/components/admin/finance-board";
import { formatMonthTitle, todayISO } from "@/lib/datetime";
import { dailyRevenue, percentChange, summarize } from "@/lib/finance-rules";
import { requireAdmin } from "@/lib/session";
import { EXPENSE_CATEGORIES } from "@/lib/expense-categories";
import { getFinanceMonth, monthKey, parseMonth, shiftMonth } from "@/server/queries/finance";

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const admin = await requireAdmin();
  if (!admin) redirect(await shopPath("/perfil"));
  const params = await searchParams;
  const today = todayISO();
  const { year, monthIndex } = parseMonth(params.mes, today);
  const previous = shiftMonth(year, monthIndex, -1);
  const next = shiftMonth(year, monthIndex, 1);

  const [current, before] = await Promise.all([
    getFinanceMonth(year, monthIndex),
    getFinanceMonth(previous.year, previous.monthIndex),
  ]);
  const summary = summarize(current.entries);
  const previousSummary = summarize(before.entries);

  return (
    <FinanceBoard
      key={monthKey(year, monthIndex)}
      monthTitle={formatMonthTitle(year, monthIndex)}
      monthKey={monthKey(year, monthIndex)}
      previousKey={monthKey(previous.year, previous.monthIndex)}
      nextKey={monthKey(next.year, next.monthIndex)}
      isCurrentMonth={monthKey(year, monthIndex) === today.slice(0, 7)}
      defaultExpenseDate={today.startsWith(monthKey(year, monthIndex)) ? today : current.start}
      summary={summary}
      revenueChange={percentChange(summary.revenueCents, previousSummary.revenueCents)}
      profitChange={percentChange(summary.profitCents, previousSummary.profitCents)}
      doneCount={current.doneCount}
      planVisits={current.planVisits}
      averageTicketCents={current.averageTicketCents}
      expectedCents={current.expectedCents}
      noShows={current.noShows}
      topServices={current.topServices}
      daily={dailyRevenue(current.entries, current.days)}
      expenses={current.expenses}
      categories={EXPENSE_CATEGORIES}
    />
  );
}
