"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/components/tenant/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_BRAND_COLOR } from "@/lib/shop-path";
import { saveBrandAction } from "@/server/actions/brand";

const PALETTE = [
  [DEFAULT_BRAND_COLOR, "Azul"],
  ["#0a0a0a", "Preto"],
  ["#b91c1c", "Vermelho"],
  ["#15803d", "Verde"],
  ["#a16207", "Dourado"],
  ["#7e22ce", "Roxo"],
] as const;

export function BrandBoard(props: {
  slug: string;
  name: string;
  logoUrl: string;
  brandColor: string;
  accessLabel: string;
  supportHref: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(props.name);
  const [color, setColor] = useState(props.brandColor);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(props.logoUrl);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [origin, setOrigin] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => setOrigin(window.location.origin), []);
  const link = `${origin}/${props.slug}`;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    const data = new FormData();
    data.set("name", name);
    data.set("brandColor", color);
    if (file) data.set("logo", file);
    if (removeLogo) data.set("removeLogo", "1");
    const result = await saveBrandAction(data);
    setSaving(false);
    setMessage(result.ok ? "Marca atualizada." : result.error);
    if (result.ok) {
      setFile(null);
      setRemoveLogo(false);
      router.refresh();
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-xl border border-line bg-surface p-4">
      <div>
        <h2 className="text-2xl">Minha barbearia</h2>
        <p className="text-sm text-muted">Compartilhe este link com os seus clientes.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-lg bg-surface-2 px-3 py-2 text-sm">{origin ? link : `/${props.slug}`}</code>
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setMessage("Link copiado.");
            } catch {
              setMessage("Não foi possível copiar. Selecione o link e copie manualmente.");
            }
          }}
        >
          Copiar link
        </Button>
      </div>
      <p className="text-sm text-muted">
        {props.accessLabel}{" "}
        <a className="text-blue" href={props.supportHref} target="_blank" rel="noreferrer">Falar com o suporte</a>
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="brand-name">Nome da barbearia</Label>
          <Input id="brand-name" maxLength={40} value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="brand-color">Cor principal</Label>
          <div className="flex flex-wrap items-center gap-2">
            <input id="brand-color" type="color" className="h-11 w-14 rounded-lg border border-line bg-surface" value={color} onChange={(event) => setColor(event.target.value)} />
            {PALETTE.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                aria-pressed={color === value}
                title={label}
                className="size-9 rounded-full border-2 border-white shadow ring-1 ring-line aria-pressed:ring-2 aria-pressed:ring-ink"
                style={{ background: value }}
                onClick={() => setColor(value)}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="brand-logo">Logo (JPG, PNG ou WEBP até 900 KB)</Label>
        {preview && (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Prévia da logo" className="h-16 w-28 object-contain" />
            <Button type="button" variant="ghost" onClick={() => { setFile(null); setPreview(""); setRemoveLogo(true); }}>Remover logo</Button>
          </div>
        )}
        <Input
          id="brand-logo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="py-2"
          onChange={(event) => {
            const next = event.target.files?.[0] ?? null;
            setFile(next);
            if (next) {
              setPreview(URL.createObjectURL(next));
              setRemoveLogo(false);
            }
          }}
        />
      </div>
      <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar marca"}</Button>
      {message && <p className="text-sm text-blue" role="status">{message}</p>}
    </form>
  );
}
