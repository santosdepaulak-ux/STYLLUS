"use client";

import Link from "@/components/tenant/link";
import { useEffect, useState } from "react";
import { usePathname } from "@/components/tenant/navigation";
import {
  BadgeDollarSign,
  CalendarDays,
  CalendarRange,
  House,
  Crown,
  Inbox,
  LayoutGrid,
  Menu,
  Scissors,
  Settings,
  ShoppingBag,
  UserRound,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import type { FeatureSet } from "@/lib/features";
import { Logo } from "@/components/brand/logo";
import { InstallAppButton } from "@/components/layout/install-app-button";
import { NotificationBell } from "@/components/layout/notification-bell";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string; short?: string; icon: LucideIcon; primary?: boolean };

const MOBILE_MAX = 5;

function clientLinks(features: FeatureSet): NavLink[] {
  return [
    ...(features.home ? [{ href: "/inicio", label: "Início", icon: House, primary: true }] : []),
    ...(features.profile ? [{ href: "/perfil", label: "Perfil", icon: UserRound, primary: true }] : []),
    { href: "/agendar", label: "Agendar", icon: CalendarDays, primary: true },
    ...(features.catalog ? [{ href: "/cortes", label: "Cortes", icon: Scissors, primary: true }] : []),
    ...(features.shop ? [{ href: "/loja", label: "Loja", icon: ShoppingBag, primary: true }] : []),
    ...(features.plans ? [{ href: "/planos", label: "Planos", icon: Crown }] : []),
  ];
}

function adminLinks(features: FeatureSet): NavLink[] {
  return [
    { href: "/admin/agenda", label: "Agenda", icon: CalendarRange, primary: true },
    ...(features.requests ? [{ href: "/admin/pedidos", label: "Pedidos", icon: Inbox, primary: true }] : []),
    { href: "/admin/financas", label: "Finanças", icon: Wallet, primary: true },
    { href: "/admin/clientes", label: "Clientes", icon: Users, primary: true },
    ...(features.services ? [{ href: "/admin/servicos", label: "Serviços", icon: BadgeDollarSign }] : []),
    ...(features.catalog ? [{ href: "/admin/cortes", label: "Catálogo", icon: LayoutGrid }] : []),
    ...(features.shop ? [{ href: "/admin/loja", label: "Loja", icon: ShoppingBag }] : []),
    ...(features.plans ? [{ href: "/admin/planos", label: "Planos", icon: Crown }] : []),
    { href: "/admin/configuracoes", label: "Configurações", short: "Config", icon: Settings },
    { href: "/perfil", label: "Perfil", icon: UserRound },
  ];
}

const DEFAULT_FEATURES: FeatureSet = {
  mode: "COMPLEX",
  services: true,
  catalog: true,
  profile: true,
  requests: true,
  shop: false,
  loyalty: false,
  plans: false,
  home: true,
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function splitMobile(links: NavLink[]) {
  if (links.length <= MOBILE_MAX) return { bar: links, more: [] as NavLink[] };
  const bar = links.filter((link) => link.primary).slice(0, MOBILE_MAX - 1);
  return { bar, more: links.filter((link) => !bar.includes(link)) };
}

export function AppShell({
  role,
  pendingCount = 0,
  features = DEFAULT_FEATURES,
  children,
}: {
  role: "CLIENT" | "ADMIN";
  pendingCount?: number;
  features?: FeatureSet;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const links = role === "ADMIN" ? adminLinks(features) : clientLinks(features);
  const { bar, more } = splitMobile(links);
  const moreActive = more.some((link) => isActive(pathname, link.href));
  const columns = bar.length + (more.length > 0 ? 1 : 0);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  const badge = (link: NavLink, className: string) =>
    link.href === "/admin/pedidos" && pendingCount > 0 ? <span className={className}>{pendingCount}</span> : null;

  return (
    <div className="min-h-screen bg-bg text-ink">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 overflow-y-auto border-r border-line bg-surface px-4 py-5 md:flex md:flex-col">
        <div className="flex items-start justify-between gap-2">
          <Logo />
          <div className="relative z-50 flex items-center gap-1">
            <InstallAppButton />
            <NotificationBell />
          </div>
        </div>
        <div className="barber-stripe mt-4 rounded-full" aria-hidden />
        <nav className="mt-8 flex flex-col gap-1" aria-label="Navegação principal">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition duration-200 ease-out",
                  isActive(pathname, link.href) ? "bg-blue/10 text-blue" : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
                <span className="flex-1">{link.label}</span>
                {badge(link, "rounded-full bg-blue px-2 py-0.5 text-xs text-white")}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="md:pl-64">
        <header className="relative z-50 flex items-center justify-between border-b border-line px-4 py-2 md:hidden">
          <Logo />
          <div className="relative z-50 flex items-center gap-1">
            <InstallAppButton />
            <NotificationBell />
          </div>
        </header>
        <main className="safe-bottom mx-auto w-full max-w-5xl px-4 py-5">{children}</main>
      </div>

      {moreOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setMoreOpen(false)} aria-hidden />
      )}
      {moreOpen && (
        <div
          id="mobile-more-menu"
          className="fixed inset-x-0 z-50 rounded-t-2xl border-t border-line bg-surface p-3 shadow-lg md:hidden"
          style={{ bottom: "calc(3.5rem + env(safe-area-inset-bottom))" }}
          role="dialog"
          aria-label="Mais opções"
        >
          <ul className="grid grid-cols-3 gap-2">
            {more.map((link) => {
              const Icon = link.icon;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      "flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border text-xs",
                      isActive(pathname, link.href) ? "border-blue bg-blue/10 text-blue" : "border-line text-ink",
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Navegação inferior"
      >
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${Math.max(columns, 1)}, minmax(0, 1fr))` }}>
          {bar.map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    "relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[10px] leading-tight",
                    isActive(pathname, link.href) ? "text-blue" : "text-muted",
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                  <span className="max-w-full truncate">{link.short ?? link.label}</span>
                  {badge(link, "absolute right-1 top-1 rounded-full bg-blue px-1.5 text-[10px] text-white")}
                </Link>
              </li>
            );
          })}
          {more.length > 0 && (
            <li>
              <button
                type="button"
                aria-expanded={moreOpen}
                aria-controls="mobile-more-menu"
                onClick={() => setMoreOpen((current) => !current)}
                className={cn(
                  "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[10px] leading-tight",
                  moreOpen || moreActive ? "text-blue" : "text-muted",
                )}
              >
                {moreOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
                Mais
              </button>
            </li>
          )}
        </ul>
      </nav>
    </div>
  );
}
