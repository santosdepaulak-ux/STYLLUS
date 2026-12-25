"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Scissors, UserRound, CalendarRange, LayoutGrid } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

const clientLinks = [
  { href: "/perfil", label: "Perfil", icon: UserRound },
  { href: "/agendar", label: "Agendar", icon: CalendarDays },
  { href: "/cortes", label: "Cortes", icon: Scissors },
];

const adminLinks = [
  { href: "/admin/agenda", label: "Agenda", icon: CalendarRange },
  { href: "/admin/cortes", label: "Catálogo", icon: LayoutGrid },
];

export function AppShell({
  role,
  children,
}: {
  role: "CLIENT" | "ADMIN";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const links = role === "ADMIN" ? [...clientLinks, ...adminLinks] : clientLinks;

  return (
    <div className="min-h-screen bg-bg text-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-surface px-5 py-6 md:flex md:flex-col">
        <Logo />
        <nav className="mt-10 flex flex-col gap-2" aria-label="Navegação principal">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition duration-200 ease-out",
                  active ? "bg-gold/15 text-gold-light" : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="md:pl-64">
        <header className="flex items-center justify-between border-b border-line px-4 py-3 md:hidden">
          <Logo />
        </header>
        <main className="safe-bottom mx-auto w-full max-w-5xl px-4 py-5">{children}</main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Navegação inferior"
      >
        <ul className={cn("grid", role === "ADMIN" ? "grid-cols-5" : "grid-cols-3")}>
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 text-[11px]",
                    active ? "text-gold" : "text-muted",
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
