"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="space-y-3">
      <h1 className="text-3xl">Não foi possível abrir a agenda</h1>
      <Button onClick={reset}>Tentar de novo</Button>
    </div>
  );
}
