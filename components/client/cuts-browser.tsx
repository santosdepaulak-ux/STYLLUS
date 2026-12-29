"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "@/components/tenant/navigation";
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
  description: string;
};

const TYPES = [
  { id: "crespo", value: "CRESPO", label: "Crespo", hint: "Fios bem fechados, tipo 4" },
  { id: "liso", value: "LISO", label: "Liso", hint: "Fio reto, sem onda" },
  { id: "ondulado", value: "ONDULADO", label: "Ondulado", hint: "Onda em S, tipo 2" },
  { id: "cacheado", value: "CACHEADO", label: "Cacheado", hint: "Cachos definidos, tipo 3" },
] as const;

const SIZES = [
  { id: "pequeno", value: "PEQUENO", label: "Pequeno", hint: "Curto, máquina ou tesoura baixa" },
  { id: "medio", value: "MEDIO", label: "Médio", hint: "Comprimento intermediário" },
  { id: "grande", value: "GRANDE", label: "Grande", hint: "Volume ou comprimento maior" },
] as const;

const SIZE_LABEL = { PEQUENO: "Pequeno", MEDIO: "Médio", GRANDE: "Grande" } as const;
const TYPE_LABEL = { CRESPO: "Crespo", LISO: "Liso", ONDULADO: "Ondulado", CACHEADO: "Cacheado" } as const;

export function CutsBrowser({ cuts, shopWhatsapp }: { cuts: Cut[]; shopWhatsapp: string }) {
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
        <p className="text-sm text-muted">Escolha o tipo de cabelo e o tamanho. A foto mostra o corte e as mesmas características do filtro.</p>
      </div>

      {!selectedType && (
        <div className="grid grid-cols-2 gap-3">
          {TYPES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id, null)}
              className="min-h-28 rounded-xl border border-line bg-surface p-4 text-left shadow-sm transition duration-200 ease-out hover:-translate-y-0.5 hover:border-blue"
            >
              <span className="font-display text-3xl text-ink">{item.label}</span>
              <span className="mt-1 block text-xs text-muted">{item.hint}</span>
            </button>
          ))}
        </div>
      )}

      {selectedType && !selectedSize && (
        <div className="space-y-3">
          <p className="text-sm text-muted">Tipo selecionado: <span className="font-medium text-blue">{selectedType.label}</span></p>
          <div className="grid grid-cols-3 gap-2">
            {SIZES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(selectedType.id, item.id)}
                className="min-h-20 rounded-xl border border-line bg-surface px-2 transition duration-200 ease-out hover:border-blue"
              >
                <span className="block font-medium">{item.label}</span>
                <span className="mt-1 block text-[11px] text-muted">{item.hint}</span>
              </button>
            ))}
          </div>
          <Button type="button" variant="ghost" onClick={() => setFilter(null, null)}>Trocar filtros</Button>
        </div>
      )}

      {selectedType && selectedSize && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3">
            <p className="text-sm">
              {results.length} cortes · <span className="text-blue">{selectedType.label}</span> · <span className="text-blue">{selectedSize.label}</span>
            </p>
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
                <article key={cut.id} className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
                  <div className="aspect-[3/4] overflow-hidden bg-surface-2">
                    <HaircutImage
                      src={cut.imageUrl}
                      fallbackSrc={cut.fallbackUrl}
                      alt={`Foto do corte ${cut.name}, cabelo ${TYPE_LABEL[cut.hairType].toLowerCase()} ${SIZE_LABEL[cut.size].toLowerCase()}`}
                      className="h-full w-full object-cover object-top transition duration-200 ease-out hover:scale-105"
                    />
                  </div>
                  <div className="space-y-2 p-3">
                    <h2 className="text-xl leading-none">{cut.name}</h2>
                    <div className="flex flex-wrap gap-1">
                      <span className="rounded-full border border-blue/30 bg-blue/10 px-2 py-0.5 text-[11px] text-blue">
                        {TYPE_LABEL[cut.hairType]}
                      </span>
                      <span className="rounded-full border border-red/30 bg-red/10 px-2 py-0.5 text-[11px] text-red">
                        {SIZE_LABEL[cut.size]}
                      </span>
                    </div>
                    <p className="text-xs text-muted">{cut.description}</p>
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
                href={whatsappHref(shopWhatsapp, whatsMessage)}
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
