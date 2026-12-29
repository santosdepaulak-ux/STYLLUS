"use client";

import { useState } from "react";
import Link from "@/components/tenant/link";
import { useRouter } from "@/components/tenant/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { logoutAction } from "@/server/actions/auth";
import { changePinAction, updateProfileAction } from "@/server/actions/profile";

export function AdminAccount({ name, phone }: { name: string; phone: string }) {
  const router = useRouter();
  const [editName, setEditName] = useState(name);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [message, setMessage] = useState("");
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-6 animate-rise">
      <header className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-ink bg-ink font-display text-2xl text-white">
          {initials}
        </div>
        <div>
          <h1 className="text-4xl">{name}</h1>
          <p className="text-sm text-muted">Conta do administrador</p>
        </div>
      </header>

      <section className="rounded-xl border border-line bg-surface p-4 shadow-sm">
        <h2 className="text-2xl">Operação</h2>
        <p className="mt-1 text-sm text-muted">Pedidos, cancelamentos e agenda ficam nas abas da barbearia.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/admin/pedidos">Abrir pedidos</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/agenda">Ver agenda</Link>
          </Button>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-2xl">Seus dados</h2>
        <div className="space-y-2">
          <Label htmlFor="admin-name">Nome</Label>
          <Input id="admin-name" value={editName} onChange={(event) => setEditName(event.target.value)} />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            const result = await updateProfileAction({ name: editName, phone });
            setMessage(result.ok ? "Dados atualizados." : result.error);
            if (result.ok) router.refresh();
          }}
        >
          Salvar dados
        </Button>
        <div className="space-y-2 pt-2">
          <Label htmlFor="admin-current-pin">PIN atual</Label>
          <Input id="admin-current-pin" inputMode="numeric" maxLength={4} value={currentPin} onChange={(event) => setCurrentPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />
          <Label htmlFor="admin-new-pin">Novo PIN</Label>
          <Input id="admin-new-pin" inputMode="numeric" maxLength={4} value={newPin} onChange={(event) => setNewPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />
          <Label htmlFor="admin-confirm-pin">Confirmar novo PIN</Label>
          <Input id="admin-confirm-pin" inputMode="numeric" maxLength={4} value={confirmPin} onChange={(event) => setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            const result = await changePinAction({ currentPin, newPin, confirmPin });
            setMessage(result.ok ? "PIN atualizado." : result.error);
          }}
        >
          Trocar PIN
        </Button>
        {message && <p className="text-sm text-blue" role="status">{message}</p>}
        <Button type="button" variant="outline" onClick={() => void logoutAction()}>
          Sair
        </Button>
      </section>
    </div>
  );
}
