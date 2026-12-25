"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg px-4 text-center">
      <h1 className="text-4xl text-gold">Algo deu errado</h1>
      <p className="max-w-md text-muted">Não foi possível carregar esta página. Tente novamente.</p>
      <Button onClick={reset}>Tentar de novo</Button>
    </div>
  );
}
