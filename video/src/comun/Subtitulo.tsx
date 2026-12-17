// Subtítulos (12.2): 64 px peso 800 en vertical, 56 px en horizontal, máximo
// 2 líneas, blanco sobre tinta o tinta sobre papel. Siempre en la zona segura.
import type { CSSProperties } from "react";
import { prog } from "./anim";

export interface LineaSubtitulo {
  desde: number;
  hasta: number;
  texto: string;
}

export function Subtitulos({
  f,
  lineas,
  claro = false,
  tamano = 64,
  style,
}: {
  f: number;
  lineas: LineaSubtitulo[];
  /** true: blanco (sobre tinta). */
  claro?: boolean;
  tamano?: number;
  style?: CSSProperties;
}) {
  const activa = lineas.find((l) => f >= l.desde && f < l.hasta);
  if (!activa) return null;
  const entra = prog(f, activa.desde, 8);
  const sale = 1 - prog(f, activa.hasta - 6, 6);
  const o = Math.min(entra, sale);
  return (
    <div
      style={{
        position: "absolute",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        ...style,
      }}
    >
      <div
        style={{
          fontSize: tamano,
          lineHeight: 1.1,
          fontWeight: 800,
          letterSpacing: "-0.02em",
          color: claro ? "#FFFFFF" : "var(--color-tinta)",
          textWrap: "balance",
          opacity: o,
          transform: `translateY(${(1 - entra) * 16}px)`,
          maxHeight: tamano * 1.1 * 2 + 4,
          overflow: "hidden",
        }}
      >
        {activa.texto}
      </div>
    </div>
  );
}
