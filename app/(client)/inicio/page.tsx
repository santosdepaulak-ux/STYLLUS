import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Info } from "lucide-react";
import { InstagramIcon, WhatsappIcon } from "@/components/brand/social-icons";
import { getFeatures } from "@/lib/features";
import { whatsappHref } from "@/lib/phone";
import { getShopProfile } from "@/lib/shop-profile";
import { requireUser } from "@/lib/session";

const BUTTON =
  "group flex min-h-14 w-full items-center gap-3 rounded-xl bg-ink px-4 text-white shadow-[0_6px_18px_-10px_rgba(0,0,0,.6)] transition duration-200 ease-out hover:-translate-y-0.5 hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue";

export const dynamic = "force-dynamic";

export default async function HomeTabPage() {
  const user = await requireUser();
  if (!user) redirect("/entrar");
  const features = await getFeatures();
  if (!features.home) redirect(features.profile ? "/perfil" : "/agendar");
  const shop = await getShopProfile();
  const firstName = user.name?.split(" ")[0];

  return (
    <div className="relative -mx-4 -my-5 min-h-[calc(100dvh-9rem)] overflow-hidden px-4 py-10 md:mx-0 md:my-0 md:min-h-[calc(100dvh-4rem)] md:rounded-2xl">
      <div
        className="pointer-events-none absolute inset-0 bg-[url('/brand/pattern.svg')] bg-[length:160px_160px] opacity-90"
        aria-hidden
      />
      <div className="relative mx-auto flex max-w-md flex-col items-center gap-6 animate-rise">
        <div className="rounded-3xl border border-line bg-white/90 p-4 shadow-[0_10px_30px_-18px_rgba(0,0,0,.45)] backdrop-blur">
          <Image src="/brand/logo.png" alt="STYLLUS BARBEARIA" width={1600} height={1007} priority className="h-auto w-36" />
        </div>
        <div className="text-center">
          <h1 className="text-4xl">Styllus Barbearia</h1>
          {firstName && <p className="text-sm text-muted">Olá, {firstName}! Que bom te ver por aqui.</p>}
          <div className="mx-auto mt-3 h-1 w-24 rounded-full bg-[repeating-linear-gradient(135deg,var(--color-red)_0_8px,#fff_8px_12px,var(--color-blue)_12px_20px,#fff_20px_24px)]" aria-hidden />
        </div>

        <nav className="grid w-full gap-3" aria-label="Atalhos da barbearia">
          <a className={BUTTON} href={whatsappHref(shop.whatsapp, "Olá! Vim pelo app da STYLLUS BARBEARIA.")} target="_blank" rel="noreferrer">
            <WhatsappIcon />
            <span className="flex-1 text-center text-base font-medium">WhatsApp</span>
            <span className="size-6" aria-hidden />
          </a>
          {shop.instagramUrl && (
            <a className={BUTTON} href={shop.instagramUrl} target="_blank" rel="noreferrer">
              <InstagramIcon />
              <span className="flex-1 text-center text-base font-medium">Instagram</span>
              <span className="size-6" aria-hidden />
            </a>
          )}
          <Link className={BUTTON} href="/informacoes">
            <Info className="size-6" aria-hidden />
            <span className="flex-1 text-center text-base font-medium">Informações da barbearia</span>
            <span className="size-6" aria-hidden />
          </Link>
        </nav>
      </div>
    </div>
  );
}
