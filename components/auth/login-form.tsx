"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PhoneField } from "@/components/auth/phone-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction } from "@/server/actions/auth";

export function LoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const result = await loginAction({ phone, pin });
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push(result.data.role === "ADMIN" ? "/admin/agenda" : "/perfil");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-line bg-surface p-6 shadow-lg">
      <Logo />
      <h1 className="mt-6 text-4xl text-ink">Entrar</h1>
      <p className="mt-1 text-sm text-muted">Use seu telefone e o PIN de 4 dígitos.</p>
      <div className="mt-6 space-y-4">
        <PhoneField id="phone" value={phone} onChange={setPhone} />
        <div className="space-y-2">
          <Label htmlFor="pin">PIN</Label>
          <Input
            id="pin"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={4}
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </div>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Entrando..." : "Entrar"}
        </Button>
      </div>
      <p className="mt-4 text-center text-sm text-muted">
        Ainda não tem cadastro?{" "}
        <Link href="/cadastro" className="text-gold-light underline-offset-4 hover:underline">
          Criar conta
        </Link>
      </p>
    </form>
  );
}
