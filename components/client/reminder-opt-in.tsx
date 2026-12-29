"use client";
import { shopFetch } from "@/components/tenant/navigation";

import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";

type State = "checking" | "unsupported" | "ios-install" | "off" | "on" | "denied";

function base64ToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function ReminderOptIn({ publicKey }: { publicKey: string | null }) {
  const [state, setState] = useState<State>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function check() {
      if (!publicKey) return setState("unsupported");
      if (isIOS() && !isStandalone()) return setState("ios-install");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setState("unsupported");
      }
      if (Notification.permission === "denied") return setState("denied");
      const registration = await navigator.serviceWorker.getRegistration();
      const existing = await registration?.pushManager.getSubscription();
      setState(existing ? "on" : "off");
    }
    void check();
  }, [publicKey]);

  async function enable() {
    if (!publicKey) return;
    setBusy(true);
    setError("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const registration = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64ToUint8Array(publicKey),
      });
      const response = await shopFetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!response.ok) throw new Error("save");
      setState("on");
    } catch {
      setError("Não foi possível ativar os lembretes neste aparelho.");
    } finally {
      setBusy(false);
    }
  }

  if (state === "checking" || state === "unsupported") return null;

  return (
    <section className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4">
      <BellRing className="h-6 w-6 text-blue" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-ink">Lembretes no celular</p>
        <p className="text-sm text-muted">
          {state === "on" && "Ativados neste aparelho. Você recebe um aviso no dia anterior e 2 horas antes."}
          {state === "off" && "Receba um aviso no dia anterior e 2 horas antes do seu horário."}
          {state === "denied" && "As notificações estão bloqueadas. Libere nas configurações do navegador."}
          {state === "ios-install" && "No iPhone, adicione o app à tela inicial pelo botão ao lado do sino para receber lembretes."}
        </p>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      </div>
      {state === "off" && (
        <Button type="button" onClick={() => void enable()} disabled={busy}>
          {busy ? "Ativando..." : "Ativar lembretes"}
        </Button>
      )}
    </section>
  );
}
