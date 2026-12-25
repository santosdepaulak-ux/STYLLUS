"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PhoneField } from "@/components/auth/phone-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ENTRANCE_MS, RazorReveal, prefersReducedMotion } from "@/components/auth/razor-reveal";
import { registerAction } from "@/server/actions/auth";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [entering, setEntering] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const result = await registerAction({ name, phone, pin, confirmPin });
    if (!result.ok) {
      setLoading(false);
      setError(result.error);
      return;
    }
    setEntering(true);
    const delay = prefersReducedMotion() ? 0 : ENTRANCE_MS;
    window.setTimeout(() => {
      router.push("/perfil");
      router.refresh();
    }, delay);
  }

  return (
    <>
    {entering && <RazorReveal />}
    <form onSubmit={onSubmit} className="rounded-xl border border-line bg-surface/90 p-6 shadow-lg">
      <Logo />
      <h1 className="mt-6 text-4xl text-ink">Criar conta</h1>
      <p className="mt-1 text-sm text-muted">Nome, telefone e um PIN de 4 dígitos. Sem SMS.</p>
      <div className="mt-6 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Nome</Label>
          <Input id="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <PhoneField id="phone" value={phone} onChange={setPhone} />
        <div className="space-y-2">
          <Label htmlFor="pin">PIN</Label>
          <Input
            id="pin"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPin">Confirmar PIN</Label>
          <Input
            id="confirmPin"
            inputMode="numeric"
            maxLength={4}
            value={confirmPin}
            onChange={(event) => setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </div>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Criando..." : "Cadastrar e entrar"}
        </Button>
      </div>
      <p className="mt-4 text-center text-sm text-muted">
        Já tem conta?{" "}
        <Link href="/entrar" className="text-gold-light underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </form>
    </>
  );
}
