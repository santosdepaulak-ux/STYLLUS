import { cn } from "@/lib/utils";

export function WhatsappIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={cn("size-6", className)} aria-hidden>
      <path d="M3 21l1.65-4.6A9 9 0 1 1 7.6 19.4Z" />
      <path
        transform="translate(7.2 7.2) scale(0.4)"
        strokeWidth={4.5}
        d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"
      />
    </svg>
  );
}

export function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={cn("size-6", className)} aria-hidden>
      <rect x={2.5} y={2.5} width={19} height={19} rx={5.5} />
      <circle cx={12} cy={12} r={4.3} />
      <circle cx={17.4} cy={6.6} r={0.9} fill="currentColor" stroke="none" />
    </svg>
  );
}
