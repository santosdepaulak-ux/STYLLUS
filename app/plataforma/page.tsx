import { notFound } from "next/navigation";
import { PlatformBoard, PlatformLogin } from "@/components/platform/platform-board";
import { formatMonthTitle, todayISO } from "@/lib/datetime";
import { isPlatformAdmin, platformConfigured } from "@/lib/platform-auth";
import { requestShop } from "@/lib/tenant";
import { monthKey, parseMonth, shiftMonth } from "@/server/queries/finance";
import { getPlatformDashboard } from "@/server/queries/platform";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plataforma", robots: { index: false } };

export default async function PlatformPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  if ((await requestShop()).slug) notFound();
  if (!(await isPlatformAdmin())) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-10">
        <PlatformLogin configured={platformConfigured()} />
      </main>
    );
  }
  const today = todayISO();
  const { mes } = await searchParams;
  const { year, monthIndex } = parseMonth(mes, today);
  const previous = shiftMonth(year, monthIndex, -1);
  const next = shiftMonth(year, monthIndex, 1);
  const dashboard = await getPlatformDashboard(year, monthIndex);
  return (
    <PlatformBoard
      {...dashboard}
      month={{
        title: formatMonthTitle(year, monthIndex),
        key: monthKey(year, monthIndex),
        previous: monthKey(previous.year, previous.monthIndex),
        next: monthKey(next.year, next.monthIndex),
        current: monthKey(year, monthIndex) === today.slice(0, 7),
      }}
    />
  );
}
