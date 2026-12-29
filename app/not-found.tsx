import Link from "@/components/tenant/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg px-4 text-center">
      <h1 className="text-4xl text-ink">Página não encontrada</h1>
      <p className="text-muted">O endereço que você abriu não existe.</p>
      <Button asChild>
        <Link href="/perfil">Voltar ao início</Link>
      </Button>
    </div>
  );
}
