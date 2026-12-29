"use client";

import { useMemo } from "react";
import { usePathname as useNextPathname, useRouter as useNextRouter } from "next/navigation";
import { useShop } from "@/components/tenant/shop-context";
import { splitShopPath, withShop, withoutShop } from "@/lib/shop-path";

export { useSearchParams } from "next/navigation";

export function useRouter() {
  const router = useNextRouter();
  const { slug } = useShop();
  return useMemo(
    () => ({
      back: () => router.back(),
      forward: () => router.forward(),
      refresh: () => router.refresh(),
      push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(withShop(slug, href), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        router.replace(withShop(slug, href), options),
      prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) =>
        router.prefetch(withShop(slug, href), options),
    }),
    [router, slug],
  );
}

export function usePathname() {
  const pathname = useNextPathname();
  const { slug } = useShop();
  return withoutShop(slug, pathname);
}

export function shopFetch(path: string, init?: RequestInit) {
  return fetch(withShop(splitShopPath(window.location.pathname)?.slug, path), init);
}
