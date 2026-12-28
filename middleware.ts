import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

const PUBLIC_PATHS = new Set(["/entrar", "/cadastro"]);

export default auth((request) => {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.has(pathname);
  const session = request.auth;

  if (!session?.user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  if (session?.user && isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = session.user.role === "ADMIN" ? "/admin/agenda" : "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/admin") && session?.user?.role !== "ADMIN") {
    const url = request.nextUrl.clone();
    url.pathname = "/perfil";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (session?.user?.role === "ADMIN" && (pathname === "/agendar" || pathname === "/cortes" || pathname === "/loja" || pathname.startsWith("/loja/"))) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/cortes" ? "/admin/cortes" : pathname === "/loja" || pathname.startsWith("/loja/") ? "/admin/loja" : "/admin/pedidos";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api/auth|api/cron|_next/static|_next/image|favicon.ico|manifest.json|icons/|haircuts/|uploads/|sw.js|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
};
