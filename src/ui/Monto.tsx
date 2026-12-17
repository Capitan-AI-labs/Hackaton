// "Bs 140" con odómetro: cada dígito que cambia rueda hacia arriba (hacia
// abajo si el número baja, como al deshacer). Puro: el progreso entra por props.

import type { CSSProperties } from "react";
import { miles } from "../engine/formato";

export interface MontoProps {
  valor: number;
  /** Valor de partida mientras rueda. */
  desde?: number;
  /** 0 → muestra "desde"; 1 → muestra "valor". Ya con la curva aplicada. */
  progreso?: number;
  tamano?: "principal" | "secundario" | number;
  /** Escala del pulso (1.04 → 1). */
  escala?: number;
  className?: string;
  style?: CSSProperties;
}

const MEDIDAS = {
  principal: { fs: 72, lh: 72, ls: "-0.03em" },
  secundario: { fs: 48, lh: 52, ls: "-0.02em" },
};

function Columna({ de, a, progreso, alto, baja }: { de: number; a: number; progreso: number; alto: number; baja: boolean }) {
  const pasos = baja ? -((de - a + 10) % 10) : (a - de + 10) % 10;
  const pos = de + pasos * progreso + 10;
  return (
    <span style={{ display: "block", height: alto, overflow: "hidden" }}>
      <span style={{ display: "block", transform: `translateY(${-pos * alto}px)` }}>
        {Array.from({ length: 30 }, (_, k) => (
          <span key={k} style={{ display: "block", height: alto, lineHeight: `${alto}px` }}>
            {k % 10}
          </span>
        ))}
      </span>
    </span>
  );
}

export function Monto({ valor, desde, progreso = 1, tamano = "principal", escala = 1, className = "", style }: MontoProps) {
  const m = typeof tamano === "number" ? { fs: tamano, lh: tamano, ls: "-0.03em" } : MEDIDAS[tamano];
  const final = miles(valor);
  const rueda = desde != null && desde !== valor && progreso < 1;
  const inicial = miles(desde ?? valor);
  const n = Math.max(final.length, inicial.length);
  const a = inicial.padStart(n, " ");
  const b = final.padStart(n, " ");
  const baja = (desde ?? valor) > valor;
  return (
    <span
      className={`numeros inline-flex items-baseline whitespace-nowrap ${className}`}
      style={{ transform: escala !== 1 ? `scale(${escala})` : undefined, transformOrigin: "left bottom", ...style }}
    >
      <span className="sr-only">Bs {final}</span>
      <span aria-hidden style={{ fontSize: Math.round(m.fs * 0.45), lineHeight: 1, fontWeight: 800, marginRight: 6, letterSpacing: "-0.01em" }}>
        Bs
      </span>
      <span aria-hidden style={{ position: "relative", display: "inline-block", fontSize: m.fs, lineHeight: `${m.lh}px`, fontWeight: 800, letterSpacing: m.ls }}>
        <span style={{ visibility: rueda ? "hidden" : "visible" }}>{rueda ? b.replace(/ /g, "") || final : final}</span>
        {rueda && (
          <span style={{ position: "absolute", right: 0, top: 0, display: "flex", height: m.lh }}>
            {[...b].map((ch, i) => {
              const ch0 = a[i];
              const esDigito = /\d/.test(ch) && /\d/.test(ch0);
              if (esDigito && ch !== ch0) {
                return <Columna key={i} de={Number(ch0)} a={Number(ch)} progreso={progreso} alto={m.lh} baja={baja} />;
              }
              if (ch === " ") return null;
              const aparece = ch0 === " " || ch0 === undefined;
              return (
                <span
                  key={i}
                  style={{
                    display: "block",
                    height: m.lh,
                    opacity: aparece ? progreso : 1,
                    transform: aparece ? `translateY(${(1 - progreso) * m.lh * 0.4}px)` : undefined,
                  }}
                >
                  {ch}
                </span>
              );
            })}
          </span>
        )}
      </span>
    </span>
  );
}
