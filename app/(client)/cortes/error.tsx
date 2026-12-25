"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="space-y-3">
      <h1 className="text-3xl">Não foi possível carregar os cortes</h1>
      <Button onClick={reset}>Tentar de novo</Button>
    </div>
  );
}
