import NextAuth from "next-auth";
import { NextResponse, type NextRequest } from "next/server";
import { authConfig } from "@/auth.config";
import { APP_SEGMENTS, SHOP_COOKIE, SHOP_HEADER, isValidShopSlug, splitShopPath, withShop } from "@/lib/shop-path";

const { auth } = NextAuth(authConfig);

const PUBLIC_PATHS = new Set(["/entrar", "/cadastro"]);
const PLATFORM_SEGMENTS = new Set(["criar-barbearia", "plataforma"]);
const GLOBAL_API = ["/api/media/", "/api/logo/", "/api/manifest/", "/api/health"];

function cleanHeaders(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete(SHOP_HEADER);
  return headers;
}

function rememberedShop(request: NextRequest): string | null {
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const url = new URL(referer);
      const fromReferer = url.host === request.nextUrl.host ? splitShopPath(url.pathname) : null;
      if (fromReferer) return fromReferer.slug;
    } catch {
      // Ignore malformed referer headers.
    }
  }
  const cookie = request.cookies.get(SHOP_COOKIE)?.value;
  return cookie && isValidShopSlug(cookie) ? cookie : null;
}

export default auth((request) => {
  const original = request.nextUrl.pathname;
  const first = original.split("/")[1] ?? "";
  let slug: string | null = null;
  let pathname = original;

  const scoped = splitShopPath(original);
  if (scoped) {
    slug = scoped.slug;
    pathname = scoped.path;
  } else if (original === "/" || PLATFORM_SEGMENTS.has(first) || GLOBAL_API.some((prefix) => original.startsWith(prefix))) {
    return NextResponse.next({ request: { headers: cleanHeaders(request) } });
  } else if (APP_SEGMENTS.has(first)) {
    const remembered = rememberedShop(request);
    const url = request.nextUrl.clone();
    if (!remembered) {
      if (original.startsWith("/api/")) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
      url.pathname = "/";
      url.search = "";
      return NextResponse.redirect(url);
    }
    if (original.startsWith("/api/")) {
      slug = remembered;
    } else {
      url.pathname = withShop(remembered, original);
      return NextResponse.redirect(url);
    }
  } else {
    return NextResponse.next({ request: { headers: cleanHeaders(request) } });
  }

  const shopSlug = slug as string;
  const session = request.auth?.user?.shopSlug === shopSlug ? request.auth : null;
  const isPublic = PUBLIC_PATHS.has(pathname);
  const isApi = pathname.startsWith("/api/");

  function go(path: string, search = "") {
    const url = request.nextUrl.clone();
    url.pathname = withShop(shopSlug, path);
    url.search = search;
    return remember(NextResponse.redirect(url));
  }

  function remember(response: NextResponse) {
    if (request.cookies.get(SHOP_COOKIE)?.value !== shopSlug) {
      response.cookies.set(SHOP_COOKIE, shopSlug, { path: "/", sameSite: "lax", httpOnly: true, maxAge: 60 * 60 * 24 * 180 });
    }
    return response;
  }

  if (isApi) {
    if (!session?.user) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  } else {
    if (!session?.user && !isPublic) {
      return go("/entrar", pathname === "/" ? "" : `?callbackUrl=${encodeURIComponent(pathname)}`);
    }

    if (session?.user && isPublic) {
      return go(session.user.role === "ADMIN" ? "/admin/agenda" : "/");
    }

    if (pathname.startsWith("/admin") && session?.user?.role !== "ADMIN") {
      return go("/perfil");
    }

    if (session?.user?.role === "ADMIN" && (pathname === "/agendar" || pathname === "/cortes" || pathname === "/loja" || pathname.startsWith("/loja/"))) {
      return go(pathname === "/cortes" ? "/admin/cortes" : pathname === "/loja" || pathname.startsWith("/loja/") ? "/admin/loja" : "/admin/pedidos");
    }
  }

  const headers = cleanHeaders(request);
  headers.set(SHOP_HEADER, shopSlug);
  const target = request.nextUrl.clone();
  target.pathname = pathname;
  return remember(NextResponse.rewrite(target, { request: { headers } }));
});

export const config = {
  matcher: [
    "/((?!api/auth|api/cron|_next/static|_next/image|favicon.ico|manifest.json|icons/|haircuts/|uploads/|brand/|sw.js|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
};
