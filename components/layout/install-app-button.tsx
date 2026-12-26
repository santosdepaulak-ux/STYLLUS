"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { installGuide, isStandaloneDisplay } from "@/lib/install-app";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function readPrompt() {
  return (window as Window & { __styllusInstallPrompt?: BeforeInstallPromptEvent }).__styllusInstallPrompt;
}

function clearPrompt() {
  (window as Window & { __styllusInstallPrompt?: BeforeInstallPromptEvent }).__styllusInstallPrompt = undefined;
}

export function InstallAppButton() {
  const [ready, setReady] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [open, setOpen] = useState(false);
  const [guide, setGuide] = useState(() => installGuide("", "", 0));

  useEffect(() => {
    const standalone = isStandaloneDisplay({
      displayModeStandalone: window.matchMedia("(display-mode: standalone)").matches,
      iosStandalone: (window.navigator as Navigator & { standalone?: boolean }).standalone,
    });
    setInstalled(standalone);
    setGuide(installGuide(navigator.userAgent, navigator.platform, navigator.maxTouchPoints));
    setReady(true);

    const onInstalled = () => {
      setInstalled(true);
      setOpen(false);
      clearPrompt();
    };
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function addToHomeScreen() {
    const promptEvent = readPrompt();
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      clearPrompt();
      if (choice.outcome === "accepted") setInstalled(true);
      return;
    }
    setOpen(true);
  }

  if (!ready || installed) return null;

  return (
    <>
      <button
        type="button"
        className="relative z-50 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink"
        aria-label="Adicionar à tela inicial"
        onClick={() => void addToHomeScreen()}
      >
        <Download className="h-5 w-5" aria-hidden />
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-title"
          onClick={() => setOpen(false)}
        >
          <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-5" onClick={(event) => event.stopPropagation()}>
            <h2 id="install-title" className="text-3xl">{guide.title}</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink">
              {guide.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <Button type="button" className="mt-4 w-full" onClick={() => setOpen(false)}>
              Entendi
            </Button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
