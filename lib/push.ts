import webpush from "web-push";
import { prisma } from "@/lib/prisma";
import { withShop } from "@/lib/shop-path";
import { getCurrentShop } from "@/lib/tenant";

let configured: boolean | null = null;

export function vapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY || null;
}

function configure(): boolean {
  if (configured !== null) return configured;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    configured = false;
    return configured;
  }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:contato@styllus.app", publicKey, privateKey);
  configured = true;
  return configured;
}

export async function sendPushToUser(userId: string, payload: { title: string; body: string; href: string }) {
  if (!configure()) return;
  const shop = await getCurrentShop();
  const scoped = { ...payload, href: withShop(shop.slug, payload.href) };
  const subscriptions = await prisma.pushSubscription.findMany({ where: { userId } });
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
          JSON.stringify(scoped),
          { TTL: 60 * 60 },
        );
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await prisma.pushSubscription.delete({ where: { id: subscription.id } }).catch(() => undefined);
        }
      }
    }),
  );
}
