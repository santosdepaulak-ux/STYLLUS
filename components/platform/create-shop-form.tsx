"use client";

import { useEffect, useState } from "react";
import { PhoneField } from "@/components/auth/phone-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeShopSlug } from "@/lib/shop-path";
import { createShopAction } from "@/server/actions/platform";

const digits = (value: string) => value.replace(/\D/g, "").slice(0, 4);

export function CreateShopForm() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [host, setHost] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => setHost(window.location.host), []);

  const finalSlug = normalizeShopSlug(slugEdited ? slug : name);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const result = await createShopAction({ name, slug: finalSlug, ownerName, phone, pin, confirmPin });
    if (!result.ok) {
      setLoading(false);
      setError(result.error);
      return;
    }
    window.location.assign(`/${result.data.slug}/admin/configuracoes`);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="shop-name">Nome da barbearia</Label>
        <Input id="shop-name" maxLength={40} placeholder="Barbearia do João" value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="shop-slug">Link da barbearia</Label>
        <Input
          id="shop-slug"
          maxLength={40}
          autoCapitalize="none"
          value={slugEdited ? slug : finalSlug}
          placeholder="barbearia-do-joao"
          onChange={(event) => {
            setSlugEdited(event.target.value !== "");
            setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
          }}
        />
        <p className="break-all text-xs text-muted">
          Seus clientes vão abrir: <strong className="text-ink">{host}/{finalSlug || "sua-barbearia"}</strong>
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="owner-name">Seu nome</Label>
        <Input id="owner-name" autoComplete="name" value={ownerName} onChange={(event) => setOwnerName(event.target.value)} />
      </div>
      <PhoneField id="owner-phone" value={phone} onChange={setPhone} />
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="owner-pin">PIN</Label>
          <Input id="owner-pin" inputMode="numeric" maxLength={4} value={pin} onChange={(event) => setPin(digits(event.target.value))} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="owner-confirm">Confirmar PIN</Label>
          <Input id="owner-confirm" inputMode="numeric" maxLength={4} value={confirmPin} onChange={(event) => setConfirmPin(digits(event.target.value))} />
        </div>
      </div>
      <p className="text-xs text-muted">Com esse telefone e PIN você entra como dono da barbearia.</p>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <Button type="submit" className="auth-submit w-full" disabled={loading}>
        {loading ? "Criando..." : "Criar e entrar"}
      </Button>
    </form>
  );
}
