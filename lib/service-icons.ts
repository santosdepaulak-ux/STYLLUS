export const SERVICE_ICONS = [
  { id: "cabelo", label: "Cabelo" },
  { id: "barba", label: "Barba" },
  { id: "sobrancelha", label: "Sobrancelha" },
  { id: "cabelo-barba", label: "Cabelo e barba" },
  { id: "cabelo-sobrancelha", label: "Cabelo e sobrancelha" },
  { id: "completo", label: "Cabelo, barba e sobrancelha" },
  { id: "quimica", label: "Química e coloração" },
  { id: "infantil", label: "Infantil" },
  { id: "tesoura", label: "Outro serviço" },
] as const;

export type ServiceIconId = (typeof SERVICE_ICONS)[number]["id"];

export const SERVICE_ICON_GROUPS: { title: string; icons: ServiceIconId[] }[] = [
  { title: "Cabelo", icons: ["cabelo", "cabelo-sobrancelha", "infantil", "quimica"] },
  { title: "Barba", icons: ["barba"] },
  { title: "Cabelo e barba", icons: ["cabelo-barba", "completo"] },
  { title: "Outros", icons: ["sobrancelha", "tesoura"] },
];

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function isServiceIcon(value: string): value is ServiceIconId {
  return SERVICE_ICONS.some((icon) => icon.id === value);
}

export function guessServiceIcon(name: string): ServiceIconId {
  const text = normalize(name);
  if (/(infantil|kids|crianca|baby)/.test(text)) return "infantil";
  if (/(luzes|platinad|pigment|colora|tintura|quimica|nevou|reflexo|progressiva|alisa)/.test(text)) return "quimica";
  const hair = /(cabelo|corte|degrade|social|maquina|tesoura|navalhad)/.test(text);
  const beard = /(barba|bigode)/.test(text);
  const brow = /(sobrancelha|sombrancelha)/.test(text);
  if (hair && beard && brow) return "completo";
  if (hair && beard) return "cabelo-barba";
  if (hair && brow) return "cabelo-sobrancelha";
  if (beard) return "barba";
  if (brow) return "sobrancelha";
  if (hair) return "cabelo";
  return "tesoura";
}

export function resolveServiceIcon(icon: string | null | undefined, name: string): ServiceIconId {
  return icon && isServiceIcon(icon) ? icon : guessServiceIcon(name);
}
