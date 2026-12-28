import { Check } from "lucide-react";
import type { LoyaltyProgress } from "@/lib/loyalty-rules";

export function LoyaltyCard({ progress }: { progress: LoyaltyProgress }) {
  const missing = progress.goal - progress.stamps;
  return (
    <section
      className={`space-y-3 rounded-xl border p-4 ${progress.rewardReady ? "border-2 border-success bg-success/10" : "border-line bg-surface"}`}
      aria-label="Cartão fidelidade"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-2xl">Cartão fidelidade</h2>
        <p className="text-sm text-muted">{progress.stamps}/{progress.goal}</p>
      </div>
      <ol className="grid grid-cols-5 gap-2 sm:grid-cols-10">
        {Array.from({ length: progress.goal }, (_, index) => {
          const filled = index < progress.stamps;
          return (
            <li
              key={index}
              className={`flex aspect-square items-center justify-center rounded-full border-2 text-xs ${filled ? "border-blue bg-blue text-white" : "border-dashed border-line text-muted"}`}
              aria-label={filled ? `Carimbo ${index + 1}` : `Carimbo ${index + 1} vazio`}
            >
              {filled ? <Check className="h-4 w-4" aria-hidden /> : index + 1}
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-ink">
        {progress.rewardReady
          ? `Você ganhou: ${progress.reward}. Avise na barbearia para usar.`
          : `Faltam ${missing} ${missing === 1 ? "atendimento" : "atendimentos"} para ganhar: ${progress.reward}.`}
      </p>
    </section>
  );
}
