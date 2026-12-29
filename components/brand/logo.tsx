"use client";

import { useShop } from "@/components/tenant/shop-context";
import { cn } from "@/lib/utils";

function lines(name: string): string[] {
  const words = name.trim().toUpperCase().split(/\s+/);
  if (words.length < 2) return words;
  if (name.length > 22 && words.length >= 3) {
    const target = Math.ceil(name.length / 3);
    const out: string[] = [];
    for (const word of words) {
      const last = out.length - 1;
      if (last >= 0 && (out[last].length + word.length + 1 <= target || out.length === 3)) out[last] += ` ${word}`;
      else out.push(word);
    }
    return out;
  }
  let best = 1;
  for (let i = 1; i < words.length; i += 1) {
    const gap = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
    const current = Math.abs(words.slice(0, best).join(" ").length - words.slice(best).join(" ").length);
    if (gap < current) best = i;
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

export function Logo({
  variant = "header",
}: {
  variant?: "header" | "hero" | "home";
  priority?: boolean;
}) {
  const shop = useShop();
  if (shop.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={shop.logoUrl} alt={shop.name} className={cn("brand-logo", `brand-logo-${variant}`)} />
    );
  }
  const parts = lines(shop.name);
  const longest = Math.max(...parts.map((part) => part.length));
  const scale = longest > 5 ? Math.max(5.4 / longest, 0.42) : 1;
  return (
    <span
      role="img"
      aria-label={shop.name}
      className={cn(
        "brand-wordmark",
        variant === "hero" && "brand-wordmark-hero",
        variant === "home" && "brand-wordmark-home",
      )}
      style={{ "--brand-scale": scale } as React.CSSProperties}
    >
      {parts.map((part, index) => (
        <span key={index}>{part}</span>
      ))}
    </span>
  );
}
