import { useId } from "react";
import { cn } from "@/lib/utils";
import { resolveServiceIcon, type ServiceIconId } from "@/lib/service-icons";

const INK = "var(--color-ink)";
const BLUE = "var(--color-blue)";
const RED = "var(--color-red)";

type Parts = { hair: boolean; beard: boolean; brows: boolean; chemical?: boolean; kid?: boolean; tool?: boolean };

const FOCUS: Record<ServiceIconId, Parts> = {
  cabelo: { hair: true, beard: false, brows: false },
  barba: { hair: false, beard: true, brows: false },
  sobrancelha: { hair: false, beard: false, brows: true },
  "cabelo-barba": { hair: true, beard: true, brows: false },
  "cabelo-sobrancelha": { hair: true, beard: false, brows: true },
  completo: { hair: true, beard: true, brows: true },
  quimica: { hair: true, beard: false, brows: false, chemical: true },
  infantil: { hair: true, beard: false, brows: false, kid: true },
  tesoura: { hair: false, beard: false, brows: false, tool: true },
};

const SHOWS_BEARD: ServiceIconId[] = ["barba", "cabelo-barba", "completo"];

function Sparkle({ x, y, size = 1, color }: { x: number; y: number; size?: number; color: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      d="M0 -3 L0.8 -0.8 L3 0 L0.8 0.8 L0 3 L-0.8 0.8 L-3 0 L-0.8 -0.8 Z"
      fill={color}
    />
  );
}

export function ServiceIcon({
  icon,
  name,
  className,
}: {
  icon?: string | null;
  name: string;
  className?: string;
}) {
  const id = resolveServiceIcon(icon, name);
  const focus = FOCUS[id];
  const uid = useId().replace(/:/g, "");
  const capeClip = `cape-${uid}`;
  const hairGradient = `hair-${uid}`;
  const hairFill = focus.chemical ? `url(#${hairGradient})` : focus.hair ? BLUE : INK;
  const beard = SHOWS_BEARD.includes(id);

  return (
    <span
      className={cn(
        "inline-flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-linear-to-b from-white to-surface-2",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 64 64" className="size-full">
        <defs>
          <clipPath id={capeClip}>
            <path d="M8 64 C9 52 19 47 32 47 C45 47 55 52 56 64 Z" />
          </clipPath>
          <linearGradient id={hairGradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={RED} />
            <stop offset="100%" stopColor={BLUE} />
          </linearGradient>
        </defs>

        <path d="M8 64 C9 52 19 47 32 47 C45 47 55 52 56 64 Z" fill={INK} />
        <g clipPath={`url(#${capeClip})`} strokeWidth={2.4}>
          {[6, 22, 38, 54].map((x) => (
            <g key={x}>
              <line x1={x} y1={68} x2={x + 12} y2={44} stroke={RED} />
              <line x1={x + 7} y1={68} x2={x + 19} y2={44} stroke="#ffffff" />
            </g>
          ))}
        </g>
        <path d="M27 39 L27 47 Q32 50.5 37 47 L37 39 Z" fill="#ffffff" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M25 47.6 L32 53 L39 47.6" fill="none" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

        <ellipse cx={20} cy={28.5} rx={2.6} ry={4} fill="#ffffff" stroke={INK} strokeWidth={2} />
        <ellipse cx={44} cy={28.5} rx={2.6} ry={4} fill="#ffffff" stroke={INK} strokeWidth={2} />
        <ellipse cx={32} cy={27} rx={12} ry={14} fill="#ffffff" stroke={INK} strokeWidth={2} />

        <path
          d="M19.6 25 C18.5 14 24.5 8.5 32.5 8.5 C40.5 8.5 46 13.5 44.4 25 C43 20.5 41 18.6 38.5 17.6 C34 19.6 27 19.8 22.4 18.2 C21 19.8 20.2 22 19.6 25 Z"
          fill={hairFill}
        />
        {focus.kid && (
          <path d="M31 9.5 C29.5 5 34 3.2 36 6" fill="none" stroke={BLUE} strokeWidth={2.2} strokeLinecap="round" />
        )}
        {focus.chemical && (
          <>
            <Sparkle x={48} y={10} size={1.2} color={BLUE} />
            <Sparkle x={15} y={13} size={0.9} color={RED} />
          </>
        )}

        <g fill="none" strokeLinecap="round" stroke={focus.brows ? BLUE : INK} strokeWidth={focus.brows ? 2.8 : 1.6}>
          <path d="M24.5 24.4 Q27.5 22.6 30 23.8" />
          <path d="M34 23.8 Q36.5 22.6 39.5 24.4" />
        </g>
        {focus.brows && <Sparkle x={45.5} y={19} size={0.9} color={RED} />}

        <circle cx={27.4} cy={28.4} r={1.4} fill={INK} />
        <circle cx={36.6} cy={28.4} r={1.4} fill={INK} />
        <path d="M32 29.8 L30.9 33.2 L33 33.2" fill="none" stroke={INK} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />

        {beard ? (
          <>
            <path
              d="M20.3 29 C20 39.5 25.5 45.5 32 45.5 C38.5 45.5 44 39.5 43.7 29 C42.3 33.5 39.5 35.6 36.4 35.4 C34.8 34.3 33.5 34 32 34 C30.5 34 29.2 34.3 27.6 35.4 C24.5 35.6 21.7 33.5 20.3 29 Z"
              fill={focus.beard ? BLUE : INK}
            />
            <path d="M29.2 38.4 Q32 40 34.8 38.4" fill="none" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" />
          </>
        ) : (
          <path d="M29 36.8 Q32 38.8 35 36.8" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
        )}

        {focus.tool && (
          <g transform="translate(49 15)">
            <circle r={10} fill={BLUE} />
            <g fill="none" stroke="#ffffff" strokeWidth={1.8} strokeLinecap="round">
              <circle cx={-3.6} cy={3.6} r={2.2} />
              <circle cx={3.6} cy={3.6} r={2.2} />
              <path d="M-2.2 2 L4 -5.5" />
              <path d="M2.2 2 L-4 -5.5" />
            </g>
          </g>
        )}
      </svg>
    </span>
  );
}
