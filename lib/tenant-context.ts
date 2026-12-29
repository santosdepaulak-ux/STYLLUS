import { AsyncLocalStorage } from "node:async_hooks";
import { headers } from "next/headers";
import { DEFAULT_SHOP_ID, SHOP_HEADER } from "@/lib/shop-path";

type TenantStore = { shopId: string };

const globalForTenant = globalThis as unknown as { tenantStore?: AsyncLocalStorage<TenantStore> };
const storage = (globalForTenant.tenantStore ??= new AsyncLocalStorage<TenantStore>());

export function runInShop<T>(shopId: string, work: () => Promise<T>): Promise<T> {
  return storage.run({ shopId }, async () => await work());
}

export function explicitShopId(): string | undefined {
  return storage.getStore()?.shopId;
}

/** undefined means there is no request at all (tests and scripts). */
export async function requestShopSlug(): Promise<string | null | undefined> {
  try {
    const list = await headers();
    return list.get(SHOP_HEADER);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("outside a request scope")) return undefined;
    throw error;
  }
}

export async function resolveShopId(lookup: (slug: string) => Promise<string | null>): Promise<string> {
  const explicit = explicitShopId();
  if (explicit) return explicit;
  const slug = await requestShopSlug();
  if (slug === undefined) return DEFAULT_SHOP_ID;
  if (!slug) throw new Error("Nenhuma barbearia selecionada.");
  const shopId = await lookup(slug);
  if (!shopId) throw new Error("Barbearia não encontrada.");
  return shopId;
}
