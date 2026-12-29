import { cn } from "@/lib/utils";

const PLATFORM_BRAND = "BARBERK GESTÃO";

export function PlatformLogo({ variant = "horizontal", className }: { variant?: "horizontal" | "vertical"; className?: string }) {
  const vertical = variant === "vertical";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={vertical ? "/brand/barberk/logo-vertical.svg" : "/brand/barberk/logo.svg"}
      alt={PLATFORM_BRAND}
      width={vertical ? 640 : 854}
      height={vertical ? 435 : 213}
      className={cn("h-auto select-none", className)}
      draggable={false}
    />
  );
}
