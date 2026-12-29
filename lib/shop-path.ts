export const DEFAULT_SHOP_ID = "default";
export const DEFAULT_SHOP_SLUG = "demo";
export const DEFAULT_SHOP_NAME = "SUA MARCA";
export const DEFAULT_BRAND_COLOR = "#1d4ed8";
export const SHOP_HEADER = "x-shop-slug";
export const SHOP_COOKIE = "shop_slug";

/** First path segments owned by the application itself. */
export const APP_SEGMENTS = new Set([
  "admin",
  "agendar",
  "api",
  "brand",
  "cadastro",
  "cortes",
  "criar-barbearia",
  "entrar",
  "haircuts",
  "icons",
  "informacoes",
  "inicio",
  "loja",
  "perfil",
  "planos",
  "plataforma",
  "uploads",
]);

const RESERVED = new Set([
  ...APP_SEGMENTS,
  "_next",
  "ajuda",
  "assets",
  "contato",
  "login",
  "static",
  "suporte",
  "www",
]);

export function normalizeShopSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40)
    .replace(/-$/g, "");
}

export function isValidShopSlug(slug: string): boolean {
  return /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(slug) && !RESERVED.has(slug);
}

export function splitShopPath(pathname: string): { slug: string; path: string } | null {
  const [, first = "", ...rest] = pathname.split("/");
  if (!isValidShopSlug(first)) return null;
  return { slug: first, path: `/${rest.join("/")}` };
}

const STATIC_PREFIXES = ["/_next", "/icons/", "/haircuts/", "/uploads/", "/brand/", "/api/media/", "/api/logo/"];

export function withShop(slug: string | null | undefined, href: string): string {
  if (!slug || !href.startsWith("/") || href.startsWith("//")) return href;
  if (STATIC_PREFIXES.some((prefix) => href.startsWith(prefix))) return href;
  if (href === `/${slug}` || href.startsWith(`/${slug}/`) || href.startsWith(`/${slug}?`)) return href;
  if (href === "/") return `/${slug}`;
  if (href.startsWith("/?") || href.startsWith("/#")) return `/${slug}${href.slice(1)}`;
  return `/${slug}${href}`;
}

export function withoutShop(slug: string | null | undefined, pathname: string): string {
  if (!slug) return pathname;
  if (pathname === `/${slug}`) return "/";
  if (pathname.startsWith(`/${slug}/`)) return pathname.slice(slug.length + 1);
  return pathname;
}

export function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}
