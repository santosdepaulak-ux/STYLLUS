import { shopPath } from "@/lib/tenant";
import { redirect } from "next/navigation";
import { AgendaLogout } from "@/components/client/agenda-logout";
import { BookingWizard } from "@/components/client/booking-wizard";
import { LoyaltyCard } from "@/components/client/loyalty-card";
import { PlanStatus } from "@/components/client/plan-status";
import { ReminderOptIn } from "@/components/client/reminder-opt-in";
import { RequestStatusBanner } from "@/components/client/request-status";
import { todayISO, toISODate } from "@/lib/datetime";
import { getFeatures } from "@/lib/features";
import { getLoyaltyForUser } from "@/lib/loyalty";
import { getClientPlan } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { vapidPublicKey } from "@/lib/push";
import { pickRequestStatus } from "@/lib/request-status";
import { requireUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { getShopWhatsapp } from "@/lib/shop-contact";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ obs?: string; reagendar?: string }>;
}) {
  const user = await requireUser();
  if (!user) redirect(await shopPath("/entrar"));
  if (user.role === "ADMIN") redirect(await shopPath("/admin/pedidos"));
  const params = await searchParams;
  const features = await getFeatures();
  const [services, settings, appointments, shopWhatsapp, plan, loyalty] = await Promise.all([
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
    getShopWhatsapp(),
    features.plans ? getClientPlan(user.id) : Promise.resolve(null),
    features.loyalty && !features.profile ? getLoyaltyForUser(user.id) : Promise.resolve(null),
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
  const reminders = <ReminderOptIn publicKey={vapidPublicKey()} />;

  return (
    <div className="space-y-5">
      {!features.profile && (
        <div className="flex items-center justify-end">
          <AgendaLogout />
        </div>
      )}
      {requestStatus && <RequestStatusBanner status={requestStatus} />}
      {!features.profile && features.plans && <PlanStatus plan={plan} />}
      {loyalty && <LoyaltyCard progress={loyalty} />}
      {!features.profile && reminders}
      <BookingWizard
        clientName={user.name}
        clientPhone={user.phone}
        initialNote={note}
        rescheduleId={params.reagendar}
        closeMin={settings.closeMin}
        chooseService={features.services}
        requireApproval={features.requests}
        homeHref={features.profile ? "/perfil" : "/agendar"}
        shopWhatsapp={shopWhatsapp}
        plan={plan?.active ? { name: plan.planName, serviceIds: plan.serviceIds, remaining: plan.remaining } : null}
        afterSuccess={features.profile ? reminders : null}
        services={services.map((service) => ({
          id: service.id,
          name: service.name,
          description: service.description,
          priceCents: service.priceCents,
          durationMin: service.durationMin,
          icon: service.icon,
        }))}
      />
    </div>
  );
}
