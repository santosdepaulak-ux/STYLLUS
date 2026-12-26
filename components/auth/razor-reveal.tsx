"use client";

import { createPortal } from "react-dom";

export const ENTRANCE_MS = 1500;

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function RazorReveal() {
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
              <stop offset="0%" stopColor="#f7f1de" />
              <stop offset="42%" stopColor="#c8a24a" />
              <stop offset="100%" stopColor="#8d6d28" />
            </linearGradient>
            <linearGradient id="razor-shine" x1="0" x2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0)" />
              <stop offset="50%" stopColor="rgba(255,248,230,0.95)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>
            <linearGradient id="razor-handle" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#3a2a16" />
              <stop offset="100%" stopColor="#1a120c" />
            </linearGradient>
          </defs>
          <g className="razor-assembly">
            <g className="razor-handle">
              <rect x="28" y="78" width="118" height="18" rx="9" fill="url(#razor-handle)" stroke="#c8a24a" strokeWidth="1.2" />
              <rect x="40" y="83" width="78" height="3" rx="1.5" fill="#c8a24a" opacity="0.55" />
              <circle cx="138" cy="87" r="7" fill="#141416" stroke="#e8cd8a" strokeWidth="1.4" />
            </g>
            <g className="razor-blade">
              <path
                d="M138 87 L214 62 C222 59 226 66 220 72 L146 96 Z"
                fill="url(#razor-steel)"
                stroke="#f3e2b0"
                strokeWidth="0.8"
              />
              <path className="razor-edge" d="M146 94 L216 70" stroke="#fff8e6" strokeWidth="1.4" strokeLinecap="round" />
              <rect className="razor-shine" x="150" y="68" width="28" height="22" fill="url(#razor-shine)" opacity="0.0" />
            </g>
            <circle cx="138" cy="87" r="3.2" fill="#e8cd8a" />
          </g>
        </svg>
      </div>
      <img className="razor-logo" src="/brand/logo.png" alt="" />
    </div>,
    document.body,
  );
}
