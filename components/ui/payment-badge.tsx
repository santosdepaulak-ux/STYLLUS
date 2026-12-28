import { cn } from "@/lib/utils";

const STYLES: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Aguardando confirmação", className: "border-warning/40 bg-warning/10 text-warning" },
  PAID: { label: "Pago", className: "border-success/40 bg-success/10 text-success" },
  ACTIVE: { label: "Ativo", className: "border-success/40 bg-success/10 text-success" },
  EXPIRED: { label: "Vencido", className: "border-line bg-surface-2 text-muted" },
  CANCELED: { label: "Cancelado", className: "border-red/40 bg-red/10 text-red" },
};

export function PaymentBadge({ status }: { status: string }) {
  const style = STYLES[status] ?? STYLES.PENDING;
  return <span className={cn("rounded-full border px-2 py-0.5 text-xs", style.className)}>{style.label}</span>;
}

export function paymentMethodLabel(method: string) {
  return method === "PIX" ? "Pix" : "Cartão";
}
