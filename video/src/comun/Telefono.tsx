// El celular del video: el marco de la app (src/ui/marco) escalado y con
// "cámara" (acercamiento alrededor de un punto del marco).
import type { ReactNode } from "react";
import { MarcoCelular } from "../../../src/ui/marco";

export const ANCHO_MARCO = 380;
export const ALTO_MARCO = 780;
/** Pantalla útil bajo la barra de estado. */
export const ANCHO_PANTALLA = 360;
export const ALTO_PANTALLA = 732;

export function Telefono({
  x,
  y,
  escala,
  zoom = 1,
  origen = [ANCHO_MARCO / 2, ALTO_MARCO / 2],
  hora = "15:20",
  barra = "#F5F4F0",
  barraOscura = false,
  opacidad = 1,
  children,
}: {
  /** Esquina superior izquierda del marco en el lienzo. */
  x: number;
  y: number;
  escala: number;
  zoom?: number;
  /** Punto del marco (sin escalar) que queda quieto al acercar. */
  origen?: [number, number];
  hora?: string;
  barra?: string;
  barraOscura?: boolean;
  opacidad?: number;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: ANCHO_MARCO,
        height: ALTO_MARCO,
        transformOrigin: "0 0",
        transform: `scale(${escala})`,
        opacity: opacidad,
      }}
    >
      <div style={{ transformOrigin: `${origen[0]}px ${origen[1]}px`, transform: zoom !== 1 ? `scale(${zoom})` : undefined }}>
        <MarcoCelular hora={hora} fondoBarra={barra} barraOscura={barraOscura}>
          {children}
        </MarcoCelular>
      </div>
    </div>
  );
}
