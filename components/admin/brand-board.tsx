"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/components/tenant/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BRAND_PALETTE, BRAND_THEMES, isReadablePrimary, isVisibleAccent } from "@/lib/brand-colors";
import { saveBrandAction } from "@/server/actions/brand";

function ColorPicker({ id, label, hint, value, onChange }: { id: string; label: string; hint: string; value: string; onChange: (value: string) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-ink">{label}</legend>
      <p className="text-xs text-muted">{hint}</p>
      <div className="flex flex-wrap gap-2">
        {BRAND_PALETTE.map((color) => (
          <button
            key={color.value}
            type="button"
            aria-label={`${label}: ${color.label}`}
            aria-pressed={value === color.value}
            title={color.label}
            className="size-8 rounded-full border-2 border-white shadow ring-1 ring-line transition hover:scale-110 aria-pressed:ring-2 aria-pressed:ring-ink"
            style={{ background: color.value }}
            onClick={() => onChange(color.value)}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input id={id} type="color" aria-label={`${label} personalizada`} className="h-10 w-14 rounded-lg border border-line bg-surface" value={value} onChange={(event) => onChange(event.target.value.toLowerCase())} />
        <span className="text-xs text-muted">Outra cor: {value.toUpperCase()}</span>
      </div>
    </fieldset>
  );
}

export function BrandBoard(props: {
  slug: string;
  name: string;
  logoUrl: string;
  brandColor: string;
  accentColor: string;
  accessLabel: string;
  supportHref: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(props.name);
  const [color, setColor] = useState(props.brandColor.toLowerCase());
  const [accent, setAccent] = useState(props.accentColor.toLowerCase());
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
    data.set("accentColor", accent);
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
      <div className="space-y-2">
        <Label htmlFor="brand-name">Nome da barbearia</Label>
        <Input id="brand-name" maxLength={40} value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium text-ink">Combinações prontas</p>
        <div className="flex flex-wrap gap-2">
          {BRAND_THEMES.map((theme) => {
            const active = color === theme.primary && accent === theme.accent;
            return (
              <button
                key={theme.label}
                type="button"
                aria-pressed={active}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-xs ${active ? "border-ink font-semibold" : "border-line"}`}
                onClick={() => { setColor(theme.primary); setAccent(theme.accent); }}
              >
                <span className="size-4 rounded-full" style={{ background: `linear-gradient(135deg, ${theme.primary} 50%, ${theme.accent} 50%)` }} aria-hidden />
                {theme.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <ColorPicker id="brand-color" label="Cor primária" hint="Botões, destaques e links." value={color} onChange={setColor} />
        <ColorPicker id="accent-color" label="Cor secundária" hint="Faixas, detalhes e ícones." value={accent} onChange={setAccent} />
      </div>
      {(!isReadablePrimary(color) || !isVisibleAccent(accent)) && (
        <p className="text-sm text-danger" role="alert">Essa cor está clara demais para ficar legível. Escolha um tom mais escuro.</p>
      )}
      <div className="overflow-hidden rounded-xl border border-line" aria-label="Prévia das cores">
        <div className="h-2" style={{ background: `repeating-linear-gradient(135deg, ${accent} 0 10px, #fff 10px 14px, ${color} 14px 24px, #fff 24px 28px)` }} />
        <div className="flex flex-wrap items-center gap-3 p-3">
          <span className="rounded-lg px-3 py-2 text-sm font-medium text-white" style={{ background: `linear-gradient(90deg, #0a0a0a, ${color} 58%, ${accent})` }}>Prévia</span>
          <span className="text-sm font-semibold" style={{ color }}>{name || "Sua barbearia"}</span>
          <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ color: accent, background: `${accent}1a` }}>Detalhe</span>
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
