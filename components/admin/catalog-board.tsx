"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "@/components/tenant/navigation";
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { HaircutImage } from "@/components/client/haircut-image";
import { foldText } from "@/lib/search";
import { deleteHaircutAction, saveHaircutAction, toggleHaircutAction } from "@/server/actions/haircuts";

export type CatalogCut = {
  id: string;
  name: string;
  hairType: "CRESPO" | "LISO" | "ONDULADO" | "CACHEADO";
  size: "PEQUENO" | "MEDIO" | "GRANDE";
  imageUrl: string;
  fallbackUrl: string;
  description: string;
  tags: string;
  active: boolean;
  createdAt: string;
};

const TYPE_LABEL = { CRESPO: "Crespo", LISO: "Liso", ONDULADO: "Ondulado", CACHEADO: "Cacheado" };
const SIZE_LABEL = { PEQUENO: "Pequeno", MEDIO: "Médio", GRANDE: "Grande" };

export function CatalogBoard({ cuts }: { cuts: CatalogCut[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [hairType, setHairType] = useState("");
  const [size, setSize] = useState("");
  const [sort, setSort] = useState<"name" | "hairType" | "recent">("name");
  const [editing, setEditing] = useState<CatalogCut | "new" | null>(null);
  const [lightbox, setLightbox] = useState<CatalogCut | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CatalogCut | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const filtered = useMemo(() => {
    const needle = foldText(debounced);
    const list = cuts.filter((cut) => {
      if (hairType && cut.hairType !== hairType) return false;
      if (size && cut.size !== size) return false;
      if (!needle) return true;
      return foldText(`${cut.name} ${cut.tags} ${cut.description}`).includes(needle);
    });
    return list.sort((a, b) => {
      if (sort === "hairType") return a.hairType.localeCompare(b.hairType) || a.name.localeCompare(b.name);
      if (sort === "recent") return b.createdAt.localeCompare(a.createdAt);
      return a.name.localeCompare(b.name, "pt-BR");
    });
  }, [cuts, debounced, hairType, size, sort]);

  const columns = useMemo<ColumnDef<CatalogCut>[]>(
    () => [
      { accessorKey: "name", header: "Nome" },
      { accessorKey: "hairType", header: "Tipo" },
      { accessorKey: "size", header: "Tamanho" },
    ],
    [],
  );

  const table = useReactTable({
    data: filtered,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const activeCount = cuts.filter((cut) => cut.active).length;

  return (
    <div className="space-y-5 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl">Catálogo de cortes</h1>
          <p className="text-sm text-muted">{cuts.length} cortes · {activeCount} ativos</p>
        </div>
        <Button type="button" onClick={() => setEditing("new")}>Novo corte</Button>
      </div>

      <Input
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar corte por nome, ex.: degradê, social, black power"
        aria-label="Buscar corte"
      />

      <div className="flex flex-wrap gap-2">
        <select className="min-h-11 rounded-xl border border-line bg-surface px-3" value={hairType} onChange={(event) => setHairType(event.target.value)} aria-label="Filtrar por tipo">
          <option value="">Todos os tipos</option>
          <option value="CRESPO">Crespo</option>
          <option value="LISO">Liso</option>
          <option value="ONDULADO">Ondulado</option>
          <option value="CACHEADO">Cacheado</option>
        </select>
        <select className="min-h-11 rounded-xl border border-line bg-surface px-3" value={size} onChange={(event) => setSize(event.target.value)} aria-label="Filtrar por tamanho">
          <option value="">Todos os tamanhos</option>
          <option value="PEQUENO">Pequeno</option>
          <option value="MEDIO">Médio</option>
          <option value="GRANDE">Grande</option>
        </select>
        <select className="min-h-11 rounded-xl border border-line bg-surface px-3" value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} aria-label="Ordenar">
          <option value="name">Nome</option>
          <option value="hairType">Tipo</option>
          <option value="recent">Mais recente</option>
        </select>
      </div>

      {message && <p className="text-sm text-blue">{message}</p>}

      {table.getRowModel().rows.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-6 text-center text-muted">
          Nenhum corte encontrado. Tente outro termo ou limpe os filtros.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {table.getRowModel().rows.map((row) => {
            const cut = row.original;
            return (
              <article key={cut.id} className="overflow-hidden rounded-xl border border-line bg-surface">
                <button type="button" className="block aspect-[3/4] w-full overflow-hidden" onClick={() => setLightbox(cut)} aria-label={`Abrir foto de ${cut.name}`}>
                  <HaircutImage src={cut.imageUrl} fallbackSrc={cut.fallbackUrl} alt={`Foto do corte ${cut.name}`} className="h-full w-full object-cover" />
                </button>
                <div className="space-y-2 p-3">
                  <h2 className="text-xl leading-none">{cut.name}</h2>
                  <p className="text-xs text-muted">{TYPE_LABEL[cut.hairType]} · {SIZE_LABEL[cut.size]} · {cut.active ? "Ativo" : "Inativo"}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={() => setEditing(cut)}>Editar</Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={async () => {
                        const result = await toggleHaircutAction(cut.id);
                        setMessage(result.ok ? "Status atualizado." : result.error);
                        router.refresh();
                      }}
                    >
                      {cut.active ? "Desativar" : "Ativar"}
                    </Button>
                    <Button type="button" variant="danger" onClick={() => setPendingDelete(cut)}>Excluir</Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editing && (
        <HaircutModal
          cut={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setMessage(text);
            setEditing(null);
            router.refresh();
          }}
        />
      )}

      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal="true" aria-label={`Foto de ${lightbox.name}`}>
          <button type="button" className="absolute inset-0" aria-label="Fechar foto" onClick={() => setLightbox(null)} />
          <div className="relative max-h-[90vh] w-full max-w-lg">
            <HaircutImage src={lightbox.imageUrl} fallbackSrc={lightbox.fallbackUrl} alt={`Foto do corte ${lightbox.name}`} className="max-h-[80vh] w-full rounded-xl object-contain" />
            <p className="mt-3 text-center font-display text-3xl">{lightbox.name}</p>
          </div>
        </div>
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-5">
            <h2 className="text-3xl">Excluir corte?</h2>
            <p className="mt-2 text-sm text-muted">{pendingDelete.name} será removido do catálogo.</p>
            <div className="mt-4 flex gap-2">
              <Button type="button" variant="outline" onClick={() => setPendingDelete(null)}>Voltar</Button>
              <Button
                type="button"
                variant="danger"
                onClick={async () => {
                  const result = await deleteHaircutAction(pendingDelete.id);
                  setMessage(result.ok ? "Corte excluído." : result.error);
                  setPendingDelete(null);
                  router.refresh();
                }}
              >
                Confirmar exclusão
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HaircutModal({
  cut,
  onClose,
  onSaved,
}: {
  cut: CatalogCut | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [preview, setPreview] = useState(cut?.imageUrl ?? "");
  const [error, setError] = useState("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true">
      <form
        className="max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-xl border border-line bg-surface p-5"
        action={async (formData) => {
          const result = await saveHaircutAction(formData);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onSaved(cut ? "Corte atualizado." : "Corte criado.");
        }}
      >
        <h2 className="text-3xl">{cut ? "Editar corte" : "Novo corte"}</h2>
        {cut && <input type="hidden" name="id" value={cut.id} />}
        <Input name="name" placeholder="Nome" defaultValue={cut?.name ?? ""} required />
        <select name="hairType" defaultValue={cut?.hairType ?? "CRESPO"} className="min-h-11 w-full rounded-xl border border-line bg-bg px-3">
          <option value="CRESPO">Crespo</option>
          <option value="LISO">Liso</option>
          <option value="ONDULADO">Ondulado</option>
          <option value="CACHEADO">Cacheado</option>
        </select>
        <select name="size" defaultValue={cut?.size ?? "MEDIO"} className="min-h-11 w-full rounded-xl border border-line bg-bg px-3">
          <option value="PEQUENO">Pequeno</option>
          <option value="MEDIO">Médio</option>
          <option value="GRANDE">Grande</option>
        </select>
        <Textarea name="description" placeholder="Descrição" defaultValue={cut?.description ?? ""} required />
        <Input name="tags" placeholder="Tags separadas por vírgula" defaultValue={cut?.tags ?? ""} />
        <Input name="imageUrl" placeholder="URL externa https://" defaultValue={cut?.imageUrl.startsWith("http") ? cut.imageUrl : ""} />
        <Input
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
              setError("Use JPG, PNG ou WEBP com até 2 MB.");
              return;
            }
            setPreview(URL.createObjectURL(file));
          }}
        />
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Pré-visualização do corte" className="h-40 w-full rounded-xl object-cover" />
        )}
        {cut && <input type="hidden" name="active" value={cut.active ? "true" : "false"} />}
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
          <Button type="submit">Salvar</Button>
        </div>
      </form>
    </div>
  );
}
