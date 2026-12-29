"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "@/components/tenant/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatBRL } from "@/lib/money";
import { saveProductAction, toggleProductAction } from "@/server/actions/products";

export type AdminProduct = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  stock: number;
  imageUrl: string;
  active: boolean;
};

function priceInput(cents: number) {
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function ShopBoard({ products }: { products: AdminProduct[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null);
  const [message, setMessage] = useState("");

  return (
    <div className="space-y-4 animate-rise">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-4xl">Produtos</h2>
          <p className="text-sm text-muted">Cadastre produtos com foto, valor, descrição e estoque.</p>
        </div>
        <Button type="button" className="shrink-0 whitespace-nowrap" onClick={() => setEditing("new")}>Novo produto</Button>
      </div>

      {message && <p className="text-sm text-blue" role="status">{message}</p>}

      {products.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Nenhum produto cadastrado.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {products.map((product) => (
            <li key={product.id} className="overflow-hidden rounded-xl border border-line bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.imageUrl} alt={product.name} className="h-40 w-full object-cover" />
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg text-ink">{product.name}</p>
                    <p className="text-sm text-muted">{product.description}</p>
                    <p className="mt-1 text-sm text-muted">Estoque: {product.stock}</p>
                    {!product.active && <p className="text-sm text-danger">Oculto na loja</p>}
                  </div>
                  <p className="font-display text-3xl text-blue">{formatBRL(product.priceCents)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => setEditing(product)}>Editar</Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={async () => {
                      const result = await toggleProductAction(product.id);
                      setMessage(result.ok ? (product.active ? "Produto ocultado." : "Produto ativado.") : result.error);
                      if (result.ok) router.refresh();
                    }}
                  >
                    {product.active ? "Ocultar" : "Ativar"}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && typeof document !== "undefined" && createPortal(
        <ProductModal
          product={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setMessage(text);
            router.refresh();
          }}
        />,
        document.body,
      )}
    </div>
  );
}

function ProductModal({
  product,
  onClose,
  onSaved,
}: {
  product: AdminProduct | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(product?.imageUrl ?? "");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4" role="dialog" aria-modal="true" aria-labelledby="product-title">
      <form
        className="max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-xl border border-line bg-surface p-5"
        action={async (formData) => {
          setSaving(true);
          setError("");
          const result = await saveProductAction(formData);
          setSaving(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onSaved(product ? "Produto atualizado." : "Produto criado.");
        }}
      >
        <h2 id="product-title" className="text-3xl">{product ? "Editar produto" : "Novo produto"}</h2>
        {product && <input type="hidden" name="id" value={product.id} />}
        <div className="space-y-2">
          <Label htmlFor="product-name">Nome</Label>
          <Input id="product-name" name="name" defaultValue={product?.name ?? ""} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="product-description">Descrição</Label>
          <Textarea id="product-description" name="description" defaultValue={product?.description ?? ""} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="product-price">Valor</Label>
          <Input id="product-price" name="price" inputMode="decimal" placeholder="35,00" defaultValue={product ? priceInput(product.priceCents) : ""} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="product-stock">Estoque</Label>
          <Input id="product-stock" name="stock" inputMode="numeric" defaultValue={product ? String(product.stock) : "0"} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="product-image">Foto</Label>
          <Input
            id="product-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setPreview(URL.createObjectURL(file));
            }}
          />
        </div>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Pré-visualização do produto" className="h-40 w-full rounded-xl object-cover" />
        )}
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </div>
      </form>
    </div>
  );
}
