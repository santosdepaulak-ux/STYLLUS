export const DEFAULT_ACCENT_COLOR = "#dc2626";

export const BRAND_PALETTE: { value: string; label: string }[] = [
  { value: "#1d4ed8", label: "Azul" },
  { value: "#1e3a8a", label: "Azul-marinho" },
  { value: "#0284c7", label: "Azul-céu" },
  { value: "#0891b2", label: "Ciano" },
  { value: "#0f766e", label: "Verde-água" },
  { value: "#15803d", label: "Verde" },
  { value: "#166534", label: "Verde-escuro" },
  { value: "#4d7c0f", label: "Verde-oliva" },
  { value: "#ca8a04", label: "Amarelo-mostarda" },
  { value: "#a16207", label: "Dourado" },
  { value: "#c2410c", label: "Laranja" },
  { value: "#ea580c", label: "Laranja-vivo" },
  { value: "#dc2626", label: "Vermelho-vivo" },
  { value: "#b91c1c", label: "Vermelho" },
  { value: "#7f1d1d", label: "Vinho" },
  { value: "#db2777", label: "Rosa" },
  { value: "#a21caf", label: "Magenta" },
  { value: "#7e22ce", label: "Roxo" },
  { value: "#4c1d95", label: "Roxo-escuro" },
  { value: "#92400e", label: "Caramelo" },
  { value: "#78350f", label: "Marrom" },
  { value: "#52525b", label: "Cinza" },
  { value: "#27272a", label: "Grafite" },
  { value: "#0a0a0a", label: "Preto" },
];

export const BRAND_THEMES: { label: string; primary: string; accent: string }[] = [
  { label: "Clássico", primary: "#1d4ed8", accent: "#dc2626" },
  { label: "Preto e dourado", primary: "#0a0a0a", accent: "#a16207" },
  { label: "Preto e vermelho", primary: "#0a0a0a", accent: "#dc2626" },
  { label: "Marinho e caramelo", primary: "#1e3a8a", accent: "#92400e" },
  { label: "Verde e dourado", primary: "#166534", accent: "#a16207" },
  { label: "Vinho e grafite", primary: "#7f1d1d", accent: "#27272a" },
  { label: "Roxo e rosa", primary: "#7e22ce", accent: "#db2777" },
  { label: "Petróleo e laranja", primary: "#0f766e", accent: "#ea580c" },
  { label: "Madeira", primary: "#78350f", accent: "#c2410c" },
];

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** Primary colors are also used as text and behind white labels. */
export function isReadablePrimary(hex: string): boolean {
  return 1.05 / (luminance(hex) + 0.05) >= 2.9;
}

export function isVisibleAccent(hex: string): boolean {
  return 1.05 / (luminance(hex) + 0.05) >= 1.6;
}
