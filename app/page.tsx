import Link from "next/link";
import { redirect } from "next/navigation";
import { OpenShopForm } from "@/components/platform/open-shop-form";
import { PlatformLogo } from "@/components/platform/platform-logo";
import { Button } from "@/components/ui/button";
import { getPlatformSettings } from "@/lib/platform-settings";
import { getFeatures } from "@/lib/features";
import { whatsappHref } from "@/lib/phone";
import { requireUser } from "@/lib/session";
import { requestShop, shopPath, SUPPORT_WHATSAPP } from "@/lib/tenant";

export default async function HomePage() {
  const { shop } = await requestShop();
  if (shop) {
    const user = await requireUser();
    if (!user) redirect(await shopPath("/entrar"));
    if (user.role === "ADMIN") redirect(await shopPath("/admin/agenda"));
    const features = await getFeatures();
    redirect(await shopPath(features.home ? "/inicio" : features.profile ? "/perfil" : "/agendar"));
  }

  const platform = await getPlatformSettings();

  return (
    <main className="auth-screen relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="auth-orb auth-orb-blue" aria-hidden />
      <div className="auth-orb auth-orb-red" aria-hidden />
      <div className="auth-pole" aria-hidden />
      <div className="relative z-10 w-full max-w-lg animate-rise">
        <div className="auth-card space-y-6">
          <header className="text-center">
            <PlatformLogo className="mx-auto w-64" />
            <h1 className="mt-5 text-5xl">O sistema da sua barbearia</h1>
            <p className="mt-2 text-sm text-muted">
              Agenda online, loja, planos, fidelidade e finanças. Você cria o seu link e os seus clientes entram direto nele.
            </p>
            <div className="barber-stripe mx-auto mt-4 w-28 rounded-full" aria-hidden />
          </header>
          {platform.signupsOpen && (
            <>
              <Button asChild className="auth-submit w-full">
                <Link href="/criar-barbearia">Criar minha barbearia</Link>
              </Button>
              <p className="-mt-3 text-center text-xs text-muted">{platform.trialDays} dias grátis para testar.</p>
            </>
          )}
          <OpenShopForm />
          <p className="text-center text-sm text-muted">
            Dúvidas?{" "}
            <a className="text-blue underline-offset-4 hover:underline" href={whatsappHref(SUPPORT_WHATSAPP, "Olá! Quero saber mais sobre o sistema para barbearias.")} target="_blank" rel="noreferrer">
              Fale comigo no WhatsApp
            </a>
          </p>
        </div>
      </div>
    </main>
  );
}
