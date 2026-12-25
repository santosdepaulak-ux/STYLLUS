import { NextResponse } from "next/server";
import { z } from "zod";
import { createBooking } from "@/lib/booking";
import { requireUser } from "@/lib/session";

const schema = z.object({
  serviceId: z.string().min(1),
  dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startMin: z.number().int(),
  note: z.string().max(240).optional(),
});

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Faça login para agendar." }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados inválidos." }, { status: 400 });
  }

  const created = await createBooking({
    userId: user.id,
    serviceId: parsed.data.serviceId,
    dateISO: parsed.data.dateISO,
    startMin: parsed.data.startMin,
    note: parsed.data.note,
  });

  if (!created.ok) {
    const status = created.error.includes("reservado") ? 409 : 400;
    return NextResponse.json(created, { status });
  }

  return NextResponse.json({ ok: true, data: { id: created.appointment.id } });
}
