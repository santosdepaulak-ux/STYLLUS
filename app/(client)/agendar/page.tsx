import { redirect } from "next/navigation";
import { BookingWizard } from "@/components/client/booking-wizard";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ obs?: string; reagendar?: string }>;
}) {
  const user = await requireUser();
  if (!user) redirect("/entrar");
  if (user.role === "ADMIN") redirect("/admin/pedidos");
  const params = await searchParams;
  const services = await prisma.service.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
  });

  let note = params.obs ?? "";
  if (params.reagendar) {
    const appointment = await prisma.appointment.findFirst({
      where: { id: params.reagendar, userId: user.id, status: "SCHEDULED" },
    });
    if (appointment?.note) note = appointment.note;
  }

  return (
    <BookingWizard
      clientName={user.name}
      clientPhone={user.phone}
      initialNote={note}
      rescheduleId={params.reagendar}
      services={services.map((service) => ({
        id: service.id,
        name: service.name,
        description: service.description,
        priceCents: service.priceCents,
        durationMin: service.durationMin,
      }))}
    />
  );
}
