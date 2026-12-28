import { prisma } from "@/lib/prisma";
import { getShopWhatsapp } from "@/lib/shop-contact";
import { formatAddress, instagramHandle, instagramUrl, mapEmbedUrl, mapLinkUrl, weeklyHours, type ShopAddress } from "@/lib/shop-info";

export async function getShopProfile() {
  const [row, whatsapp] = await Promise.all([
    prisma.setting.findUnique({ where: { id: 1 } }),
    getShopWhatsapp(),
  ]);
  const address: ShopAddress = {
    street: row?.addressStreet ?? "",
    number: row?.addressNumber ?? "",
    district: row?.addressDistrict ?? "",
    city: row?.addressCity ?? "",
    state: row?.addressState ?? "",
    zip: row?.addressZip ?? "",
  };
  return {
    whatsapp,
    instagramUrl: instagramUrl(row?.instagramUrl ?? ""),
    instagramHandle: instagramHandle(row?.instagramUrl ?? ""),
    addressLine: formatAddress(address),
    mapEmbedUrl: mapEmbedUrl(address),
    mapLinkUrl: mapLinkUrl(address),
    hours: weeklyHours(row?.openMin ?? 480, row?.closeMin ?? 1260, row?.closedWeekdays ?? "0"),
  };
}
