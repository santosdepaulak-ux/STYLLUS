import { cn } from "@/lib/utils";

export function Logo({
  variant = "header",
}: {
  variant?: "header" | "hero";
  priority?: boolean;
}) {
  return (
    <span
      role="img"
      aria-label="SUA MARCA"
      className={cn("brand-wordmark", variant === "hero" && "brand-wordmark-hero")}
    >
      <span>SUA</span>
      <span>MARCA</span>
    </span>
  );
}
