import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

const FALLBACK = "5544999990001";

export async function getShopWhatsapp(): Promise<string> {
  const row = await prisma.setting.findUnique({
    where: { id: 1 },
    select: { shopWhatsapp: true },
  });
  const saved = row?.shopWhatsapp ? normalizePhone(row.shopWhatsapp) : null;
  return saved ?? process.env.NEXT_PUBLIC_SHOP_WHATSAPP ?? FALLBACK;
}
