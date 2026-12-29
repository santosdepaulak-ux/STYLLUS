import { getCurrentShop, shopPath } from "@/lib/tenant";
import Link from "@/components/tenant/link";
import { redirect } from "next/navigation";
import { ChevronLeft, Clock, MapPin, Navigation } from "lucide-react";
import { InstagramIcon, WhatsappIcon } from "@/components/brand/social-icons";
import { Button } from "@/components/ui/button";
import { ServiceIcon } from "@/components/ui/service-icon";
import { todayISO, weekdayOfISO } from "@/lib/datetime";
import { getFeatures } from "@/lib/features";
import { formatBRL, formatDuration } from "@/lib/money";
import { formatPhone, whatsappHref } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { resolveServiceIcon, SERVICE_ICON_GROUPS } from "@/lib/service-icons";
import { getShopProfile } from "@/lib/shop-profile";
import { cn } from "@/lib/utils";

const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export const dynamic = "force-dynamic";

export default async function ShopInfoPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const features = await getFeatures();
  if (!features.home) redirect(await shopPath(features.profile ? "/perfil" : "/agendar"));
  const { aba } = await searchParams;
  const tab = aba === "servicos" ? "servicos" : "informacoes";

  return (
    <div className="mx-auto max-w-2xl space-y-5 animate-rise">
      <div className="relative flex min-h-11 items-center justify-center">
        <Link href="/inicio" className="absolute left-0 inline-flex size-11 items-center justify-center rounded-xl text-ink hover:bg-surface-2" aria-label="Voltar para o início">
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
        <h1 className="text-3xl">Informações</h1>
      </div>

      <div className="grid grid-cols-2 border-b border-line" role="tablist" aria-label="Informações da barbearia">
        {[
          { id: "informacoes", label: "Informações", href: "/informacoes" },
          { id: "servicos", label: "Serviços", href: "/informacoes?aba=servicos" },
        ].map((item) => (
          <Link
            key={item.id}
            href={item.href}
            role="tab"
            aria-selected={tab === item.id}
            className={cn(
              "-mb-px flex min-h-12 items-center justify-center border-b-2 text-base transition",
              tab === item.id ? "border-blue text-blue" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {tab === "informacoes" ? <InfoTab /> : <ServicesTab />}
    </div>
  );
}

async function InfoTab() {
  const [shop, brand] = await Promise.all([getShopProfile(), getCurrentShop()]);
  const today = WEEKDAY_SHORT[weekdayOfISO(todayISO())];

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-2xl"><Clock className="size-5 text-blue" aria-hidden /> Horários de atendimento</h2>
        <dl className="divide-y divide-line rounded-xl border border-line bg-surface">
          {shop.hours.map((row) => {
            const isToday = row.day === today;
            return (
              <div key={row.day} className={cn("flex items-center gap-4 px-4 py-3", isToday && "bg-blue/5")}>
                <dt className={cn("w-12 font-medium", isToday ? "text-blue" : "text-ink")}>{row.day}</dt>
                <dd className={cn("flex-1", row.closed ? "text-red" : "text-ink")}>{row.text}</dd>
                {isToday && <span className="rounded-full bg-blue px-2 py-0.5 text-xs text-white">Hoje</span>}
              </div>
            );
          })}
        </dl>
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-2xl"><MapPin className="size-5 text-accent" aria-hidden /> Endereço</h2>
        {shop.mapEmbedUrl ? (
          <>
            <p className="text-ink">{shop.addressLine}</p>
            <iframe
              title="Mapa da barbearia"
              src={shop.mapEmbedUrl}
              className="h-72 w-full rounded-xl border border-line"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            {shop.mapLinkUrl && (
              <Button asChild variant="outline" className="w-full">
                <a href={shop.mapLinkUrl} target="_blank" rel="noreferrer">
                  <Navigation className="size-4" aria-hidden /> Como chegar
                </a>
              </Button>
            )}
          </>
        ) : (
          <p className="text-sm text-muted">O endereço ainda não foi cadastrado.</p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl">Contato</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <a
            className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-surface px-4 text-ink hover:border-blue"
            href={whatsappHref(shop.whatsapp, `Olá! Vim pelo app da ${brand.name}.`)}
            target="_blank"
            rel="noreferrer"
          >
            <WhatsappIcon className="size-5 text-success" /> {formatPhone(shop.whatsapp)}
          </a>
          {shop.instagramUrl && (
            <a
              className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-surface px-4 text-ink hover:border-blue"
              href={shop.instagramUrl}
              target="_blank"
              rel="noreferrer"
            >
              <InstagramIcon className="size-5 text-accent" /> {shop.instagramHandle}
            </a>
          )}
        </div>
      </section>
    </div>
  );
}

async function ServicesTab() {
  const services = await prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  const withIcons = services.map((service) => ({ ...service, iconId: resolveServiceIcon(service.icon, service.name) }));
  const groups = SERVICE_ICON_GROUPS
    .map((group) => ({ title: group.title, items: withIcons.filter((service) => group.icons.includes(service.iconId)) }))
    .filter((group) => group.items.length > 0);

  if (groups.length === 0) return <p className="text-sm text-muted">Nenhum serviço cadastrado ainda.</p>;

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.title} className="space-y-1">
          <h2 className="text-2xl">{group.title}</h2>
          <ul className="divide-y divide-line">
            {group.items.map((service) => (
              <li key={service.id} className="flex items-center gap-4 py-3">
                <ServiceIcon icon={service.icon} name={service.name} />
                <div className="min-w-0 flex-1">
                  <p className="text-base text-ink">{service.name}</p>
                  <p className="flex items-center gap-1 text-sm text-muted">
                    <Clock className="size-3.5" aria-hidden /> {formatDuration(service.durationMin)}
                  </p>
                </div>
                <p className="font-display text-2xl text-ink">{formatBRL(service.priceCents)}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Button asChild className="w-full">
        <Link href="/agendar">Agendar horário</Link>
      </Button>
    </div>
  );
}
