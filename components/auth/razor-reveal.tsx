"use client";

import { createPortal } from "react-dom";
import { useShop } from "@/components/tenant/shop-context";

export const ENTRANCE_MS = 1500;

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function RazorReveal() {
  const shop = useShop();
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="razor-reveal" role="status" aria-live="polite" aria-label="Entrando na barbearia">
      <div className="razor-aurora" aria-hidden />
      <div className="razor-stage" aria-hidden>
        <span className="razor-orb razor-orb-a" />
        <span className="razor-orb razor-orb-b" />
        <svg className="razor-svg" viewBox="0 0 240 160">
          <defs>
            <linearGradient id="razor-steel" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="48%" stopColor="#f4f4f5" />
              <stop offset="100%" stopColor="#d4d4d8" />
            </linearGradient>
            <linearGradient id="razor-shine" x1="0" x2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0)" />
              <stop offset="50%" stopColor="rgba(255,255,255,0.95)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>
            <linearGradient id="razor-handle" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" style={{ stopColor: "var(--brand)" }} />
              <stop offset="28%" stopColor="#0a0a0a" />
              <stop offset="72%" stopColor="#0a0a0a" />
              <stop offset="100%" style={{ stopColor: "var(--accent)" }} />
            </linearGradient>
          </defs>
          <g className="razor-assembly">
            <g className="razor-handle">
              <rect x="28" y="78" width="118" height="18" rx="9" fill="url(#razor-handle)" stroke="#0a0a0a" strokeWidth="1.4" />
              <rect x="46" y="84" width="72" height="6" rx="3" fill="#ffffff" opacity="0.92" />
              <circle cx="138" cy="87" r="7" fill="#ffffff" stroke="#0a0a0a" strokeWidth="1.6" />
            </g>
            <g className="razor-blade">
              <path
                d="M138 87 L214 62 C222 59 226 66 220 72 L146 96 Z"
                fill="url(#razor-steel)"
                stroke="#0a0a0a"
                strokeWidth="1.2"
              />
              <path className="razor-edge" d="M146 94 L216 70" stroke="#0a0a0a" strokeWidth="1.4" strokeLinecap="round" />
              <rect className="razor-shine" x="150" y="68" width="28" height="22" fill="url(#razor-shine)" opacity="0.0" />
            </g>
            <circle cx="138" cy="87" r="3.2" style={{ fill: "var(--brand)" }} />
          </g>
        </svg>
      </div>
      <p className="razor-caption">{shop.name}</p>
    </div>,
    document.body,
  );
}
