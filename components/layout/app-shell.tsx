"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Scissors, UserRound, CalendarRange, LayoutGrid, Inbox, BadgeDollarSign, Settings, ShoppingBag } from "lucide-react";
import type { FeatureSet } from "@/lib/features";
import { Logo } from "@/components/brand/logo";
import { InstallAppButton } from "@/components/layout/install-app-button";
import { NotificationBell } from "@/components/layout/notification-bell";
import { cn } from "@/lib/utils";

function clientLinks(features: FeatureSet) {
  return [
    ...(features.profile ? [{ href: "/perfil", label: "Perfil", icon: UserRound }] : []),
    { href: "/agendar", label: "Agendar", icon: CalendarDays },
    ...(features.catalog ? [{ href: "/cortes", label: "Cortes", icon: Scissors }] : []),
    ...(features.shop ? [{ href: "/loja", label: "Loja", icon: ShoppingBag }] : []),
  ];
}

function adminLinks(features: FeatureSet) {
  return [
    { href: "/admin/agenda", label: "Agenda", icon: CalendarRange },
    ...(features.requests ? [{ href: "/admin/pedidos", label: "Pedidos", icon: Inbox }] : []),
    ...(features.services ? [{ href: "/admin/servicos", label: "Serviços", icon: BadgeDollarSign }] : []),
    ...(features.catalog ? [{ href: "/admin/cortes", label: "Catálogo", icon: LayoutGrid }] : []),
    ...(features.shop ? [{ href: "/admin/loja", label: "Loja", icon: ShoppingBag }] : []),
    { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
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
};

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
  const links = role === "ADMIN" ? adminLinks(features) : clientLinks(features);

  return (
    <div className="min-h-screen bg-bg text-ink">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 border-r border-line bg-surface px-4 py-5 md:flex md:flex-col">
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
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition duration-200 ease-out",
                  active ? "bg-blue/10 text-blue" : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
                <span className="flex-1">{link.label}</span>
                {link.href === "/admin/pedidos" && pendingCount > 0 && (
                  <span className="rounded-full bg-blue px-2 py-0.5 text-xs text-white">{pendingCount}</span>
                )}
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

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Navegação inferior"
      >
        <ul
          className="grid"
          style={{ gridTemplateColumns: `repeat(${Math.max(links.length, 1)}, minmax(0, 1fr))` }}
        >
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    "relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[10px] leading-tight",
                    active ? "text-blue" : "text-muted",
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                  <span className="max-w-full truncate">{link.label === "Configurações" ? "Config" : link.label}</span>
                  {link.href === "/admin/pedidos" && pendingCount > 0 && (
                    <span className="absolute right-1 top-1 rounded-full bg-blue px-1.5 text-[10px] text-white">{pendingCount}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
