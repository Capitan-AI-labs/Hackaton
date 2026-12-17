// V1 · "Un toque" (12.3): vertical 1080 × 1920, 1050 cuadros a 30 fps.
// Recibe el local por props: con un comando sale el video de cualquier peluquería.
import type React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { Burbuja, Escribiendo } from "../../src/ui/chat";
import { Monto } from "../../src/ui/Monto";
import { fitText } from "@remotion/layout-utils";
import { prog } from "./comun/anim";
import { Entrada, Fondo } from "./comun/Entrada";
import { Subtitulos } from "./comun/Subtitulo";
import { ALTO_MARCO, ANCHO_MARCO, Telefono } from "./comun/Telefono";
import { resolverLocal, resumenNoche, type LocalVideo, type PropsLocal } from "./datos";
import { AppLlego, AppSinReserva, ChatCliente, zoomLlego } from "./escenas/telefono";
import { FAMILIA } from "./fuente";

export const PROPS_UN_TOQUE: PropsLocal = { nombre: "Barbería Juan", rubro: "peluqueria" };

const ANCHO = 1080;
const PAPEL = "#F5F4F0";
const TINTA = "#0E0E10";

// Zona segura vertical: nada importante en los 250 px de arriba ni en los 400 de abajo.
const BANDA = { top: 258, height: 144 };
const ESCALA_TEL = 1.415;
const TEL_X = Math.round((ANCHO - ANCHO_MARCO * ESCALA_TEL) / 2);
const TEL_Y = 414;
export const BORDE_INFERIOR_TEL = TEL_Y + ALTO_MARCO * ESCALA_TEL;

function SubtituloV1({ f, lineas, claro = false }: { f: number; lineas: { desde: number; hasta: number; texto: string }[]; claro?: boolean }) {
  return <Subtitulos f={f} lineas={lineas} claro={claro} style={{ left: 70, right: 70, ...BANDA }} />;
}

// 1 · Gancho -------------------------------------------------------------------

const GANCHO = "¿Cuántos clientes se te van cuando estás lleno?";

function Gancho() {
  const f = useCurrentFrame();
  const palabras = GANCHO.split(" ");
  return (
    <Fondo color={TINTA}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "0 70px" }}>
        <div
          style={{
            fontSize: 64,
            lineHeight: 1.1,
            fontWeight: 800,
            letterSpacing: "-0.02em",
            color: "#FFFFFF",
            textAlign: "center",
            textWrap: "balance",
            maxWidth: 940,
            marginTop: -60,
          }}
        >
          {palabras.map((p, i) => {
            const t = prog(f, 4 + i * 4, 8);
            return (
              <span key={i} style={{ display: "inline-block", opacity: t, transform: `translateY(${(1 - t) * 20}px)`, marginRight: i < palabras.length - 1 ? "0.26em" : 0 }}>
                {p}
              </span>
            );
          })}
        </div>
      </AbsoluteFill>
    </Fondo>
  );
}

// 2 · El cliente ----------------------------------------------------------------

function EscenaCliente({ l }: { l: LocalVideo }) {
  const f = useCurrentFrame();
  return (
    <Fondo color={PAPEL}>
      <SubtituloV1
        f={f}
        lineas={[
          { desde: 4, hasta: 134, texto: "Te reservan por WhatsApp." },
          { desde: 136, hasta: 9999, texto: "Dos toques. Sin apps." },
        ]}
      />
      <Entrada f={f}>
        <Telefono x={TEL_X} y={TEL_Y} escala={ESCALA_TEL} barra="#008069" barraOscura>
          <ChatCliente f={f} l={l} />
        </Telefono>
      </Entrada>
    </Fondo>
  );
}

// 3 · El peluquero ----------------------------------------------------------------

function EscenaPeluquero({ l }: { l: LocalVideo }) {
  const f = useCurrentFrame();
  return (
    <Fondo color={PAPEL}>
      <SubtituloV1 f={f} lineas={[{ desde: 4, hasta: 9999, texto: "Tú solo tocas “Llegó”." }]} />
      <Entrada f={f}>
        <Telefono x={TEL_X} y={TEL_Y} escala={ESCALA_TEL} zoom={zoomLlego(f)} origen={[150, 60]}>
          <AppLlego f={f} l={l} />
        </Telefono>
      </Entrada>
    </Fondo>
  );
}

// 4 · Sin reserva ----------------------------------------------------------------

function EscenaSinReserva({ l }: { l: LocalVideo }) {
  const f = useCurrentFrame();
  return (
    <Fondo color={PAPEL}>
      <SubtituloV1 f={f} lineas={[{ desde: 4, hasta: 9999, texto: "¿Llegó sin avisar? Un toque." }]} />
      <Entrada f={f}>
        <Telefono x={TEL_X} y={TEL_Y} escala={ESCALA_TEL}>
          <AppSinReserva f={f} l={l} />
        </Telefono>
      </Entrada>
    </Fondo>
  );
}

// 5 · La noche ----------------------------------------------------------------

export function BurbujaNoche({ f, l, escala, desde = 26 }: { f: number; l: LocalVideo; escala: number; desde?: number }) {
  const escribiendo = f >= desde - 18 && f < desde ? prog(f, desde - 18, 4) : 0;
  const p = prog(f, desde, 9);
  return (
    <div style={{ width: 360, transformOrigin: "50% 50%", transform: `scale(${escala})` }}>
      {escribiendo > 0 && (
        <div style={{ opacity: escribiendo, display: "flex", justifyContent: "center" }}>
          <Escribiendo fase={f / 18} style={{ justifyContent: "center", marginTop: 0 }} />
        </div>
      )}
      {f >= desde && (
        <div style={{ opacity: p, transform: `translateY(${(1 - p) * 8}px) scale(${0.96 + 0.04 * p})` }}>
          <Burbuja direccion="in" hora="20:05" style={{ justifyContent: "center", marginTop: 0 }}>
            {resumenNoche(l)}
          </Burbuja>
        </div>
      )}
    </div>
  );
}

function EscenaNoche({ l }: { l: LocalVideo }) {
  const f = useCurrentFrame();
  return (
    <Fondo color={TINTA}>
      <SubtituloV1 f={f} lineas={[{ desde: 4, hasta: 9999, texto: "Cada noche sabes cuánto ganaste." }]} claro />
      <Entrada f={f}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div style={{ marginTop: 60 }}>
            <BurbujaNoche f={f} l={l} escala={2.5} />
          </div>
        </AbsoluteFill>
      </Entrada>
    </Fondo>
  );
}

// 6 · Cierre ----------------------------------------------------------------

function tamanoNombre(nombre: string): number {
  try {
    const { fontSize } = fitText({ text: nombre, withinWidth: 920, fontFamily: FAMILIA, fontWeight: 800, letterSpacing: "-0.03em" });
    return Math.max(72, Math.min(150, Math.floor(fontSize)));
  } catch {
    return 120;
  }
}

function EscenaCierre({ l }: { l: LocalVideo }) {
  const f = useCurrentFrame();
  const aparece = (desde: number): React.CSSProperties => {
    const t = prog(f, desde, 12);
    return { opacity: t, transform: `translateY(${(1 - t) * 24}px)` };
  };
  const tam = tamanoNombre(l.nombre);
  return (
    <Fondo color={l.color}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", color: "#FFFFFF", textAlign: "center", padding: "0 80px" }}>
        <div style={{ marginTop: -80, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontSize: tam, lineHeight: 1.02, fontWeight: 800, letterSpacing: "-0.03em", textWrap: "balance", ...aparece(4) }}>{l.nombre}</div>
          <div style={{ marginTop: 56, display: "flex", alignItems: "baseline", gap: 20, ...aparece(26) }}>
            <Monto valor={50} tamano={120} />
            <span style={{ fontSize: 64, fontWeight: 800, letterSpacing: "-0.02em" }}>al mes</span>
          </div>
          <div style={{ marginTop: 40, fontSize: 56, lineHeight: 1.15, fontWeight: 700, textWrap: "balance", ...aparece(48) }}>Te lo dejamos funcionando hoy.</div>
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1420, textAlign: "center", color: "#FFFFFF", fontSize: 40, fontWeight: 800, letterSpacing: "-0.01em", ...aparece(66), opacity: 0.85 * prog(f, 66, 12) }}>
        Capitán Turnos
      </div>
    </Fondo>
  );
}

// ---------------------------------------------------------------------------

export const UnToque: React.FC<PropsLocal> = (props) => {
  const l = resolverLocal(props);
  return (
    <AbsoluteFill className="lienzo" style={{ background: TINTA, "--acento": l.color } as React.CSSProperties}>
      <Sequence durationInFrames={90} name="1 · Gancho">
        <Gancho />
      </Sequence>
      <Sequence from={90} durationInFrames={240} name="2 · El cliente">
        <EscenaCliente l={l} />
      </Sequence>
      <Sequence from={330} durationInFrames={240} name="3 · El peluquero">
        <EscenaPeluquero l={l} />
      </Sequence>
      <Sequence from={570} durationInFrames={180} name="4 · Sin reserva">
        <EscenaSinReserva l={l} />
      </Sequence>
      <Sequence from={750} durationInFrames={150} name="5 · La noche">
        <EscenaNoche l={l} />
      </Sequence>
      <Sequence from={900} durationInFrames={150} name="6 · Cierre">
        <EscenaCierre l={l} />
      </Sequence>
    </AbsoluteFill>
  );
};
