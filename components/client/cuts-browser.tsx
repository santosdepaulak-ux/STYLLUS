"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { HaircutImage } from "@/components/client/haircut-image";
import { preferHaircutAction } from "@/server/actions/haircuts";
import { whatsappHref } from "@/lib/phone";

type Cut = {
  id: string;
  name: string;
  hairType: "CRESPO" | "LISO" | "ONDULADO" | "CACHEADO";
  size: "PEQUENO" | "MEDIO" | "GRANDE";
  imageUrl: string;
  fallbackUrl: string;
};

const TYPES = [
  { id: "crespo", value: "CRESPO", label: "Crespo" },
  { id: "liso", value: "LISO", label: "Liso" },
  { id: "ondulado", value: "ONDULADO", label: "Ondulado" },
  { id: "cacheado", value: "CACHEADO", label: "Cacheado" },
] as const;

const SIZES = [
  { id: "pequeno", value: "PEQUENO", label: "Pequeno" },
  { id: "medio", value: "MEDIO", label: "Médio" },
  { id: "grande", value: "GRANDE", label: "Grande" },
] as const;

export function CutsBrowser({ cuts }: { cuts: Cut[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const tipo = params.get("tipo");
  const tamanho = params.get("tamanho");
  const [notice, setNotice] = useState("");
  const [whatsMessage, setWhatsMessage] = useState("");

  const selectedType = TYPES.find((item) => item.id === tipo);
  const selectedSize = SIZES.find((item) => item.id === tamanho);

  const results = useMemo(() => {
    if (!selectedType || !selectedSize) return [];
    return cuts.filter((cut) => cut.hairType === selectedType.value && cut.size === selectedSize.value);
  }, [cuts, selectedType, selectedSize]);

  function setFilter(nextTipo: string | null, nextTamanho: string | null) {
    const query = new URLSearchParams();
    if (nextTipo) query.set("tipo", nextTipo);
    if (nextTamanho) query.set("tamanho", nextTamanho);
    router.push(`/cortes?${query.toString()}`);
  }

  return (
    <div className="space-y-5 animate-rise">
      <div>
        <h1 className="text-4xl">Sugestão de cortes</h1>
        <p className="text-sm text-muted">Escolha o tipo de cabelo e o tamanho.</p>
      </div>

      {!selectedType && (
        <div className="grid grid-cols-2 gap-3">
          {TYPES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id, null)}
              className="min-h-28 rounded-xl border border-line bg-surface p-4 text-left transition duration-200 ease-out hover:-translate-y-0.5 hover:border-gold"
            >
              <span className="font-display text-3xl text-gold">{item.label}</span>
            </button>
          ))}
        </div>
      )}

      {selectedType && !selectedSize && (
        <div className="space-y-3">
          <p className="text-sm text-muted">Tipo: {selectedType.label}</p>
          <div className="grid grid-cols-3 gap-2">
            {SIZES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(selectedType.id, item.id)}
                className="min-h-16 rounded-xl border border-line bg-surface transition duration-200 ease-out hover:border-gold"
              >
                {item.label}
              </button>
            ))}
          </div>
          <Button type="button" variant="ghost" onClick={() => setFilter(null, null)}>Trocar filtros</Button>
        </div>
      )}

      {selectedType && selectedSize && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted">{results.length} cortes encontrados</p>
            <Button type="button" variant="outline" onClick={() => setFilter(null, null)}>Trocar filtros</Button>
          </div>
          {results.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface p-5 text-center">
              <p>Nenhum corte neste tamanho.</p>
              <p className="mt-1 text-sm text-muted">Tente outro tamanho para ver mais opções.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {results.map((cut) => (
                <article key={cut.id} className="overflow-hidden rounded-xl border border-line bg-surface">
                  <div className="aspect-[3/4] overflow-hidden">
                    <HaircutImage
                      src={cut.imageUrl}
                      fallbackSrc={cut.fallbackUrl}
                      alt={`Foto do corte ${cut.name}`}
                      className="h-full w-full object-cover transition duration-200 ease-out hover:scale-105"
                    />
                  </div>
                  <div className="space-y-2 p-3">
                    <h2 className="text-xl leading-none">{cut.name}</h2>
                    <span className="inline-block rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">
                      {selectedType.label}
                    </span>
                    <Button
                      type="button"
                      className="w-full"
                      onClick={async () => {
                        const result = await preferHaircutAction(cut.id);
                        if (!result.ok) {
                          setNotice(result.error);
                          return;
                        }
                        setWhatsMessage(`Quero o corte: ${result.data.name}`);
                        router.push(`/agendar?obs=${encodeURIComponent(result.data.note)}`);
                      }}
                    >
                      Quero este corte
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
          {whatsMessage && (
            <Button asChild variant="outline">
              <a
                href={whatsappHref(process.env.NEXT_PUBLIC_SHOP_WHATSAPP ?? "5544999990001", whatsMessage)}
                target="_blank"
                rel="noreferrer"
              >
                Enviar no WhatsApp
              </a>
            </Button>
          )}
          {notice && <p className="text-sm text-danger">{notice}</p>}
        </div>
      )}
    </div>
  );
}
