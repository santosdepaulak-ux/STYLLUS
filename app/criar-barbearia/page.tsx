import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateShopForm } from "@/components/platform/create-shop-form";
import { PlatformLogo } from "@/components/platform/platform-logo";
import { getPlatformSettings } from "@/lib/platform-settings";
import { requestShop, shopPath } from "@/lib/tenant";

export default async function CreateShopPage() {
  const { slug } = await requestShop();
  if (slug) redirect(await shopPath("/"));
  const platform = await getPlatformSettings();
  if (!platform.signupsOpen) redirect("/");
  return (
    <main className="auth-screen relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="auth-pole" aria-hidden />
      <div className="relative z-10 w-full max-w-md animate-rise">
        <div className="auth-card">
          <PlatformLogo className="mx-auto mb-5 w-52" />
          <h1 className="text-center text-4xl">Criar minha barbearia</h1>
          <p className="mt-1 text-center text-sm text-muted">
            Você testa grátis por {platform.trialDays} dias. Depois ajusta logo, cores, serviços e horários.
          </p>
          <div className="mt-6"><CreateShopForm /></div>
          <p className="mt-4 text-center text-sm">
            <Link href="/" className="text-blue">Voltar</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
