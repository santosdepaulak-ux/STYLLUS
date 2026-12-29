import bcrypt from "bcryptjs";
import { platformDb } from "@/lib/prisma";
import { DEFAULT_SHOP_ID } from "@/lib/shop-path";
import { addDays, TRIAL_DAYS } from "@/lib/tenant";

const STARTER_SERVICES = [
  { slug: "cabelo", name: "Cabelo", priceCents: 3500, description: "Corte masculino com acabamento e finalização." },
  { slug: "barba", name: "Barba", priceCents: 2500, description: "Barba com acabamento e alinhamento." },
  { slug: "cabelo-barba", name: "Cabelo + Barba", priceCents: 5000, description: "Corte completo com desenho e alinhamento da barba." },
];

export async function createShop(input: {
  slug: string;
  name: string;
  ownerName: string;
  ownerPhone: string;
  pin: string;
  trialDays?: number;
}) {
  const pinHash = await bcrypt.hash(input.pin, 10);
  const catalog = await platformDb.haircut.findMany({
    where: { shopId: DEFAULT_SHOP_ID, active: true },
    orderBy: { sortOrder: "asc" },
  });

  return platformDb.$transaction(async (tx) => {
    const shop = await tx.shop.create({
      data: {
        slug: input.slug,
        name: input.name,
        ownerName: input.ownerName,
        ownerPhone: input.ownerPhone,
        status: "TRIAL",
        accessUntil: addDays(new Date(), input.trialDays ?? TRIAL_DAYS),
      },
    });
    const shopId = shop.id;
    await tx.user.create({
      data: { shopId, name: input.ownerName, phone: input.ownerPhone, pinHash, role: "ADMIN" },
    });
    await tx.setting.create({ data: { shopId, shopWhatsapp: input.ownerPhone } });
    await tx.service.createMany({
      data: STARTER_SERVICES.map((service, index) => ({ ...service, shopId, durationMin: 60, sortOrder: index + 1 })),
    });
    const shared = catalog.filter((haircut) => haircut.imageUrl.startsWith("/haircuts/"));
    if (shared.length > 0) {
      await tx.haircut.createMany({
        data: shared.map((haircut) => ({
          shopId,
          name: haircut.name,
          slug: haircut.slug,
          hairType: haircut.hairType,
          size: haircut.size,
          imageUrl: haircut.imageUrl,
          fallbackUrl: haircut.fallbackUrl,
          description: haircut.description,
          tags: haircut.tags,
          sortOrder: haircut.sortOrder,
        })),
      });
    }
    return shop;
  });
}
