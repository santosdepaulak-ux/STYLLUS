import { NextResponse } from "next/server";
import { needsAttendance } from "@/lib/attendance";
import { dateOnly, toISODate, todayISO } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const now = new Date();
  const rows = await prisma.appointment.findMany({
    where: { status: "SCHEDULED", date: { lte: dateOnly(todayISO(now)) } },
    orderBy: [{ date: "asc" }, { startMin: "asc" }],
    select: {
      id: true,
      date: true,
      startMin: true,
      endMin: true,
      status: true,
      user: { select: { name: true } },
      service: { select: { name: true } },
    },
  });
  const items = rows
    .filter((row) => needsAttendance(row.status, toISODate(row.date), row.endMin, now))
    .map((row) => ({
      id: row.id,
      dateISO: toISODate(row.date),
      startMin: row.startMin,
      clientName: row.user.name,
      serviceName: row.service.name,
    }));
  return NextResponse.json({ items });
}
