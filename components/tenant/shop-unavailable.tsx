import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { whatsappHref } from "@/lib/phone";
import { SUPPORT_WHATSAPP } from "@/lib/tenant";

function Card({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-surface p-6 text-center shadow-sm">
        {children}
      </div>
    </main>
  );
}

export function ShopUnavailable({ name }: { name: string }) {
  return (
    <Card>
      <div className="flex justify-center"><Logo /></div>
      <h1 className="text-3xl">Sistema indisponível</h1>
      <p className="text-sm text-muted">
        O agendamento online da {name} está pausado no momento. Se você é o dono da barbearia, fale com o suporte para reativar.
      </p>
      <Button asChild className="w-full">
        <a href={whatsappHref(SUPPORT_WHATSAPP, `Olá! Quero reativar o sistema da ${name}.`)} target="_blank" rel="noreferrer">
          Falar com o suporte
        </a>
      </Button>
    </Card>
  );
}

export function ShopMissing() {
  return (
    <Card>
      <h1 className="text-3xl">Barbearia não encontrada</h1>
      <p className="text-sm text-muted">Confira se o link foi digitado corretamente.</p>
      <Button asChild className="w-full">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/">Ir para a página inicial</a>
      </Button>
    </Card>
  );
}
