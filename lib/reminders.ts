import { addDaysISO, dateOnly, formatMinutes, todayISO, toISODate, zonedStart } from "@/lib/datetime";
import { platformDb, prisma } from "@/lib/prisma";
import { getCurrentShop, shopIsOpen } from "@/lib/tenant";
import { runInShop } from "@/lib/tenant-context";
import { sendPushToUser } from "@/lib/push";

const HOUR = 60 * 60 * 1000;

export type ReminderKind = "day" | "soon" | null;

export function reminderDue(
  startsAt: Date,
  now: Date,
  sent: { day: boolean; soon: boolean },
): ReminderKind {
  const left = startsAt.getTime() - now.getTime();
  if (left <= 0) return null;
  if (left <= 2 * HOUR) return sent.soon ? null : "soon";
  if (left <= 24 * HOUR) return sent.day ? null : "day";
  return null;
}

export async function sendDueReminders(now: Date = new Date()) {
  const settings = await prisma.setting.findUnique({ where: { id: 1 }, select: { remindersEnabled: true } });
  if (settings && !settings.remindersEnabled) return { sent: 0 };

  const shop = await getCurrentShop();
  const today = todayISO(now);
  const appointments = await prisma.appointment.findMany({
    where: {
      status: "SCHEDULED",
      date: { gte: dateOnly(today), lte: dateOnly(addDaysISO(today, 1)) },
      OR: [{ reminderDaySentAt: null }, { reminderSoonSentAt: null }],
    },
    include: { service: true },
  });

  let sent = 0;
  for (const appointment of appointments) {
    const dateISO = toISODate(appointment.date);
    const startsAt = zonedStart(dateISO, appointment.startMin);
    const kind = reminderDue(startsAt, now, {
      day: Boolean(appointment.reminderDaySentAt),
      soon: Boolean(appointment.reminderSoonSentAt),
    });
    if (!kind) continue;

    const when = dateISO === today ? "hoje" : "amanhã";
    const time = formatMinutes(appointment.startMin);
    const title = kind === "soon" ? "Seu horário está chegando" : "Lembrete do seu horário";
    const body = kind === "soon"
      ? `${appointment.service.name} hoje às ${time} na ${shop.name}.`
      : `${appointment.service.name} ${when} às ${time} na ${shop.name}.`;

    const claimed = await prisma.appointment.updateMany({
      where: {
        id: appointment.id,
        ...(kind === "soon" ? { reminderSoonSentAt: null } : { reminderDaySentAt: null }),
      },
      data: kind === "soon"
        ? { reminderSoonSentAt: now, reminderDaySentAt: appointment.reminderDaySentAt ?? now }
        : { reminderDaySentAt: now },
    });
    if (claimed.count === 0) continue;

    await prisma.notification.create({
      data: { userId: appointment.userId, title, body, href: "/agendar" },
    });
    await sendPushToUser(appointment.userId, { title, body, href: "/agendar" });
    sent += 1;
  }
  return { sent };
}

export async function sendAllShopReminders(now: Date = new Date()) {
  const shops = await platformDb.shop.findMany();
  let sent = 0;
  for (const shop of shops) {
    if (!shopIsOpen(shop, now)) continue;
    const result = await runInShop(shop.id, () => sendDueReminders(now));
    sent += result.sent;
  }
  return { sent };
}
