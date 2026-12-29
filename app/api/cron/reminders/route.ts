import { NextResponse } from "next/server";
import { sendAllShopReminders } from "@/lib/reminders";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET || process.env.AUTH_SECRET;
  if (!secret || request.headers.get("x-cron-secret") !== secret) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const result = await sendAllShopReminders();
  return NextResponse.json(result);
}
