export function Logo({ compact = false, onDark = false }: { compact?: boolean; onDark?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <svg
        width="44"
        height="44"
        viewBox="0 0 44 44"
        role="img"
        aria-label="Monograma SB da STYLLUS BARBEARIA"
      >
        <circle cx="22" cy="22" r="20" fill={onDark ? "#ffffff" : "#0a0a0a"} />
        <circle cx="22" cy="22" r="16.5" fill="none" stroke="#1d4ed8" strokeWidth="1.4" />
        <circle cx="22" cy="22" r="13.5" fill="none" stroke="#dc2626" strokeWidth="0.8" />
        <text
          x="22"
          y="27"
          textAnchor="middle"
          fill={onDark ? "#0a0a0a" : "#ffffff"}
          fontFamily="Georgia, serif"
          fontSize="14"
          fontWeight="700"
        >
          SB
        </text>
      </svg>
      {!compact && (
        <div className="leading-none">
          <p className={`font-display text-2xl tracking-[0.14em] ${onDark ? "text-white" : "text-ink"}`}>STYLLUS</p>
          <p className={`text-[11px] tracking-[0.28em] ${onDark ? "text-white/70" : "text-muted"}`}>BARBEARIA</p>
        </div>
      )}
    </div>
  );
}
