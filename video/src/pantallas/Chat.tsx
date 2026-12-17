// La pantalla del chat simulado, armada con los componentes de la app
// (src/ui/chat). Cada línea aparece en su cuadro; el chat se pega abajo solo
// cuando ya no entra (como un chat real).
import type { ReactNode } from "react";
import type { Saliente } from "../../../src/engine/tipos";
import { BarraEscritura, Burbuja, ChatEncabezado, ChipChat, Escribiendo, MensajeBot } from "../../../src/ui/chat";
import { prog } from "../comun/anim";
import { apretado } from "../comun/Dedo";

export type LineaChat =
  | { tipo: "chip"; texto: string; aviso?: boolean; aparece?: number }
  | { tipo: "out"; texto: string; aparece: number; hora?: string }
  | {
      tipo: "bot";
      saliente: Saliente;
      aparece: number;
      /** Hora del mensaje, si no es la de la pantalla. */
      hora?: string;
      /** Muestra "escribiendo…" desde este cuadro hasta que aparece. */
      escribiendo?: number;
      /** Botón que toca el cliente. */
      toque?: { id: string; toca: number };
    };

/** Crece de 0 a su alto real (el truco de grid 0fr → 1fr), sin medir nada. */
function Crece({ g, children }: { g: number; children: ReactNode }) {
  if (g >= 1) return <>{children}</>;
  if (g <= 0) return null;
  return (
    <div style={{ display: "grid", gridTemplateRows: `${g}fr` }}>
      <div style={{ overflow: "hidden", minHeight: 0, paddingBottom: 2 }}>{children}</div>
    </div>
  );
}

function Aparece({ f, desde, children }: { f: number; desde: number; children: ReactNode }) {
  const p = prog(f, desde, 6);
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * 8}px)` }}>{children}</div>;
}

export function PantallaChat({
  f,
  emoji,
  nombre,
  subtitulo = "Simulación",
  lineas,
  escribe,
  hora = "15:20",
  children,
}: {
  f: number;
  emoji: string;
  nombre: string;
  subtitulo?: string;
  lineas: LineaChat[];
  /** El cliente escribe en la barra: letra por letra desde `desde`, se envía en `envia`. */
  escribe?: { texto: string; desde: number; envia: number; cada?: number };
  hora?: string;
  children?: ReactNode;
}) {
  let valor = "";
  if (escribe && f >= escribe.desde && f < escribe.envia) {
    const n = Math.min(escribe.texto.length, Math.floor((f - escribe.desde) / (escribe.cada ?? 4)) + 1);
    valor = escribe.texto.slice(0, n);
  }

  return (
    <div className="relative flex h-full flex-col bg-wa-fondo">
      <ChatEncabezado emoji={emoji} nombre={nombre} subtitulo={subtitulo} />
      <div className="relative flex min-h-0 flex-1 flex-col justify-end overflow-hidden">
        <div className="shrink-0 pt-2 pb-2">
          {lineas.map((l, i) => {
            if (l.tipo === "chip") {
              const desde = l.aparece ?? -100;
              return (
                <Crece key={i} g={prog(f, desde, 6)}>
                  <ChipChat aviso={l.aviso}>{l.texto}</ChipChat>
                </Crece>
              );
            }
            if (l.tipo === "out") {
              return (
                <Crece key={i} g={prog(f, l.aparece, 7)}>
                  <Aparece f={f} desde={l.aparece}>
                    <Burbuja direccion="out" hora={l.hora ?? hora}>
                      {l.texto}
                    </Burbuja>
                  </Aparece>
                </Crece>
              );
            }
            const t = l.toque;
            const presionado = t && apretado(f, t.toca) ? t.id : null;
            const elegido = t && f >= t.toca + 6 ? t.id : null;
            const escribiendo =
              l.escribiendo != null && f >= l.escribiendo ? prog(f, l.escribiendo, 4) * (1 - prog(f, l.aparece, 7)) : 0;
            return (
              <div key={i}>
                <Crece g={escribiendo}>
                  <Escribiendo fase={f / 18} />
                </Crece>
                <Crece g={prog(f, l.aparece, 7)}>
                  <Aparece f={f} desde={l.aparece}>
                    <MensajeBot saliente={l.saliente} hora={l.hora ?? hora} deshabilitado={!!elegido} elegido={elegido} presionado={presionado} />
                  </Aparece>
                </Crece>
              </div>
            );
          })}
        </div>
        <div style={{ flex: "1 1 0", minHeight: 0 }} />
      </div>
      <BarraEscritura valor={valor} />
      {children}
    </div>
  );
}
