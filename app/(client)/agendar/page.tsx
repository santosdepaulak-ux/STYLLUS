import { redirect } from "next/navigation";
import { AgendaLogout } from "@/components/client/agenda-logout";
import { BookingWizard } from "@/components/client/booking-wizard";
import { RequestStatusBanner } from "@/components/client/request-status";
import { todayISO, toISODate } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { pickRequestStatus } from "@/lib/request-status";
import { requireUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { getFeatures } from "@/lib/features";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ obs?: string; reagendar?: string }>;
}) {
  const user = await requireUser();
  if (!user) redirect("/entrar");
  if (user.role === "ADMIN") redirect("/admin/pedidos");
  const params = await searchParams;
  const features = await getFeatures();
  const [services, settings, appointments] = await Promise.all([
    prisma.service.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
    }),
    getSettings(),
    features.profile
      ? Promise.resolve([])
      : prisma.appointment.findMany({
          where: { userId: user.id },
          include: { service: true },
          orderBy: [{ date: "asc" }, { startMin: "asc" }],
        }),
  ]);

  let note = params.obs ?? "";
  if (params.reagendar) {
    const appointment = await prisma.appointment.findFirst({
      where: { id: params.reagendar, userId: user.id, status: "SCHEDULED" },
    });
    if (appointment?.note) note = appointment.note;
  }

  const requestStatus = features.profile
    ? null
    : pickRequestStatus(
        appointments.map((item) => ({
          status: item.status,
          dateISO: toISODate(item.date),
          startMin: item.startMin,
          serviceName: item.service.name,
          cancelReason: item.cancelReason,
          updatedAt: item.updatedAt.toISOString(),
        })),
        todayISO(),
      );

  return (
    <div className="space-y-5">
      {!features.profile && (
        <div className="flex items-center justify-end">
          <AgendaLogout />
        </div>
      )}
      {requestStatus && <RequestStatusBanner status={requestStatus} />}
      <BookingWizard
        clientName={user.name}
        clientPhone={user.phone}
        initialNote={note}
        rescheduleId={params.reagendar}
        closeMin={settings.closeMin}
        chooseService={features.services}
        requireApproval={features.requests}
        homeHref={features.profile ? "/perfil" : "/agendar"}
        services={services.map((service) => ({
          id: service.id,
          name: service.name,
          description: service.description,
          priceCents: service.priceCents,
          durationMin: service.durationMin,
        }))}
      />
    </div>
  );
}
