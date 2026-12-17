// Marco de celular (para /demo y el video) y el "dedo" del video. Puros.

import type { CSSProperties, ReactNode } from "react";

export function BarraEstado({ hora, oscura = false }: { hora: string; oscura?: boolean }) {
  const color = oscura ? "#FFFFFF" : "#0E0E10";
  return (
    <div className="numeros flex h-7 shrink-0 items-center justify-between px-6 text-[13px] font-semibold" style={{ color }}>
      <span>{hora}</span>
      <span className="flex items-center gap-[6px]" aria-hidden>
        <svg width="17" height="11" viewBox="0 0 17 11" fill={color}>
          <rect x="0" y="7" width="3" height="4" rx="1" />
          <rect x="4.5" y="5" width="3" height="6" rx="1" />
          <rect x="9" y="2.5" width="3" height="8.5" rx="1" />
          <rect x="13.5" y="0" width="3" height="11" rx="1" />
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12" fill="none">
          <rect x="0.5" y="0.5" width="21" height="11" rx="3" stroke={color} opacity="0.5" />
          <rect x="2" y="2" width="15" height="8" rx="1.6" fill={color} />
          <rect x="22.5" y="4" width="1.8" height="4" rx="0.9" fill={color} opacity="0.5" />
        </svg>
      </span>
    </div>
  );
}

export function MarcoCelular({
  children,
  ancho = 360,
  alto = 760,
  hora = "15:20",
  barraOscura = false,
  fondoBarra = "#F5F4F0",
  style,
  className = "",
}: {
  children: ReactNode;
  ancho?: number;
  alto?: number;
  hora?: string;
  barraOscura?: boolean;
  fondoBarra?: string;
  style?: CSSProperties;
  className?: string;
}) {
  const borde = 10;
  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{
        width: ancho + borde * 2,
        height: alto + borde * 2,
        borderRadius: 48,
        padding: borde,
        background: "#1B1B1F",
        boxShadow: "0 0 0 1.5px #3A3A40, 0 24px 64px rgba(0,0,0,0.35)",
        ...style,
      }}
    >
      <div className="relative flex flex-col overflow-hidden" style={{ width: ancho, height: alto, borderRadius: 38, background: fondoBarra }}>
        <BarraEstado hora={hora} oscura={barraOscura} />
        <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
        <span className="absolute top-[9px] left-1/2 h-[10px] w-[10px] -translate-x-1/2 rounded-full bg-[#0B0B0D]" aria-hidden />
      </div>
    </div>
  );
}

/** El dedo del video: círculo de 56 px que se achica al tocar y deja una onda. */
export function Dedo({ x, y, escala = 1, onda = 0, visible = 1 }: { x: number; y: number; escala?: number; onda?: number; visible?: number }) {
  return (
    <div className="pointer-events-none absolute" style={{ left: x - 28, top: y - 28, width: 56, height: 56, opacity: visible, zIndex: 50 }}>
      {onda > 0 && onda < 1 && (
        <span
          className="absolute rounded-full"
          style={{
            left: 28 - 28 * (1 + onda * 1.4),
            top: 28 - 28 * (1 + onda * 1.4),
            width: 56 * (1 + onda * 1.4),
            height: 56 * (1 + onda * 1.4),
            border: "3px solid rgba(255,255,255,0.9)",
            opacity: 1 - onda,
          }}
        />
      )}
      <span
        className="absolute inset-0 rounded-full"
        style={{
          background: "rgba(255,255,255,0.85)",
          border: "1px solid rgba(0,0,0,0.15)",
          boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
          transform: `scale(${escala})`,
        }}
      />
    </div>
  );
}
