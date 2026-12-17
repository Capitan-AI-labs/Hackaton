// Entrada de cada escena: fundido y 24 px de subida en 12 cuadros (12.2).
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import { prog } from "./anim";

export function Entrada({ f, children, style, sube = 24 }: { f: number; children: ReactNode; style?: CSSProperties; sube?: number }) {
  const p = prog(f, 0, 12);
  return <AbsoluteFill style={{ opacity: p, transform: `translateY(${(1 - p) * sube}px)`, ...style }}>{children}</AbsoluteFill>;
}

/** Fondo de escena: sólido desde el primer cuadro (el corte es seco, el contenido entra). */
export function Fondo({ color, children }: { color: string; children: ReactNode }) {
  return <AbsoluteFill className="lienzo" style={{ background: color }}>{children}</AbsoluteFill>;
}
