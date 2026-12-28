"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function PixKey({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="space-y-3">
      <p className="break-all rounded-xl border border-line bg-surface-2 px-3 py-3 text-base text-ink">{value}</p>
      <Button
        type="button"
        className="w-full"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        }}
      >
        {copied ? "Chave copiada" : "Copiar chave Pix"}
      </Button>
    </div>
  );
}
