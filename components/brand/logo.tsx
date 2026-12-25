export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <svg
        width="44"
        height="44"
        viewBox="0 0 44 44"
        role="img"
        aria-label="Monograma SB da STYLLUS BARBEARIA"
      >
        <circle cx="22" cy="22" r="20" fill="#141416" stroke="#C8A24A" strokeWidth="1.5" />
        <circle cx="22" cy="22" r="16.5" fill="none" stroke="#E8CD8A" strokeWidth="0.6" />
        <text
          x="22"
          y="27"
          textAnchor="middle"
          fill="#C8A24A"
          fontFamily="Georgia, serif"
          fontSize="14"
          fontWeight="700"
        >
          SB
        </text>
      </svg>
      {!compact && (
        <div className="leading-none">
          <p className="font-display text-2xl tracking-[0.14em] text-gold">STYLLUS</p>
          <p className="text-[11px] tracking-[0.28em] text-muted">BARBEARIA</p>
        </div>
      )}
    </div>
  );
}
