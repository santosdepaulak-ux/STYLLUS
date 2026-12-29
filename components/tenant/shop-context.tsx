"use client";

import { createContext, useContext } from "react";
import { DEFAULT_ACCENT_COLOR } from "@/lib/brand-colors";
import { DEFAULT_BRAND_COLOR, DEFAULT_SHOP_NAME } from "@/lib/shop-path";

export type ShopBrand = {
  slug: string | null;
  name: string;
  logoUrl: string;
  brandColor: string;
  accentColor: string;
};

const FALLBACK: ShopBrand = {
  slug: null,
  name: DEFAULT_SHOP_NAME,
  logoUrl: "",
  brandColor: DEFAULT_BRAND_COLOR,
  accentColor: DEFAULT_ACCENT_COLOR,
};

const ShopContext = createContext<ShopBrand>(FALLBACK);

export function ShopProvider({ shop, children }: { shop: ShopBrand | null; children: React.ReactNode }) {
  return <ShopContext.Provider value={shop ?? FALLBACK}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopBrand {
  return useContext(ShopContext);
}
