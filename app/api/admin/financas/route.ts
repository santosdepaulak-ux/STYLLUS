import { NextResponse } from "next/server";
import { todayISO } from "@/lib/datetime";
import { toCSV } from "@/lib/finance-rules";
import { requireAdmin } from "@/lib/session";
import { getFinanceMonth, monthKey, parseMonth } from "@/server/queries/finance";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const url = new URL(request.url);
  const { year, monthIndex } = parseMonth(url.searchParams.get("mes") ?? undefined, todayISO());
  const data = await getFinanceMonth(year, monthIndex);
  const csv = `\uFEFF${toCSV(data.entries)}`;
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="financas-${monthKey(year, monthIndex)}.csv"`,
    },
  });
}
