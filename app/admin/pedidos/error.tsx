"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
      <h1 className="text-3xl">Não foi possível carregar os pedidos</h1>
      <p className="text-sm text-muted">Tente novamente em instantes.</p>
      <Button type="button" onClick={reset}>Tentar de novo</Button>
    </div>
  );
}
