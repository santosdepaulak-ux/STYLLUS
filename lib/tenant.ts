import { cache } from "react";
import type { Shop } from "@prisma/client";
import { DEFAULT_ACCENT_COLOR } from "@/lib/brand-colors";
import { currentShopId, platformDb } from "@/lib/prisma";
import {
  DEFAULT_BRAND_COLOR,
  DEFAULT_SHOP_ID,
  DEFAULT_SHOP_NAME,
  DEFAULT_SHOP_SLUG,
  withShop,
} from "@/lib/shop-path";
import { explicitShopId, requestShopSlug } from "@/lib/tenant-context";

export const TRIAL_DAYS = 7;
export const MONTH_DAYS = 30;
export const SUPPORT_WHATSAPP = "5544991336474";
export const PLATFORM_NAME = "BARBERK GESTÃO";

const DAY = 24 * 60 * 60 * 1000;

export type ShopAccess = "trial" | "active" | "expired" | "suspended";

export function shopAccess(shop: Pick<Shop, "status" | "accessUntil">, now: Date = new Date()): ShopAccess {
  if (shop.status === "SUSPENDED") return "suspended";
  if (shop.accessUntil && shop.accessUntil.getTime() <= now.getTime()) return "expired";
  return shop.status === "TRIAL" ? "trial" : "active";
}

export function shopIsOpen(shop: Pick<Shop, "status" | "accessUntil">, now: Date = new Date()): boolean {
  const access = shopAccess(shop, now);
  return access === "trial" || access === "active";
}

export function addDays(from: Date, days: number): Date {
  return new Date(from.getTime() + days * DAY);
}

export function extendAccess(current: Date | null, now: Date = new Date(), days: number = MONTH_DAYS): Date {
  const base = current && current.getTime() > now.getTime() ? current : now;
  return addDays(base, days);
}

function fallbackShop(): Shop {
  return {
    id: DEFAULT_SHOP_ID,
    slug: DEFAULT_SHOP_SLUG,
    name: DEFAULT_SHOP_NAME,
    logoUrl: "",
    brandColor: DEFAULT_BRAND_COLOR,
    accentColor: DEFAULT_ACCENT_COLOR,
    monthlyFeeCents: null,
    notes: "",
    ownerName: "",
    ownerPhone: "",
    status: "ACTIVE",
    accessUntil: null,
    lastPaidAt: null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  };
}

export const findShopBySlug = cache(async (slug: string) => platformDb.shop.findUnique({ where: { slug } }));

/** The barbershop named by the request path, if any. */
export const requestShop = cache(async (): Promise<{ slug: string | null; shop: Shop | null }> => {
  const slug = (await requestShopSlug()) ?? null;
  return { slug, shop: slug ? await findShopBySlug(slug) : null };
});

export async function getCurrentShop(): Promise<Shop> {
  const slug = explicitShopId() ? null : await requestShopSlug();
  if (slug) {
    const shop = await findShopBySlug(slug);
    if (shop) return shop;
  }
  const id = await currentShopId();
  const shop = await platformDb.shop.findUnique({ where: { id } });
  return shop ?? fallbackShop();
}

export async function shopPath(path: string): Promise<string> {
  const slug = await requestShopSlug();
  return withShop(slug, path);
}

export function shopBrand(shop: Shop) {
  return {
    slug: shop.slug,
    name: shop.name,
    logoUrl: shop.logoUrl,
    brandColor: shop.brandColor,
    accentColor: shop.accentColor,
  };
}
