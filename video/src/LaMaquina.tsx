// V2 · "La máquina" (12.4): horizontal 1920 × 1080, 1800 cuadros a 30 fps.
import type React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { Monto } from "../../src/ui/Monto";
import { mezcla, prog } from "./comun/anim";
import { DedoGuiado, apretado } from "./comun/Dedo";
import { Entrada, Fondo } from "./comun/Entrada";
import { ANCHO_MARCO, ALTO_MARCO, Telefono } from "./comun/Telefono";
import { preguntaServicio, primerMensaje, resolverLocal, type LocalVideo } from "./datos";
import { AppLlego, AppPlata, AppSinReserva, ChatCliente, ChatDueno } from "./escenas/telefono";
import { FormularioAlta, type EstadoAlta } from "./pantallas/Alta";
import { TablaBetas } from "./pantallas/Betas";
import { PantallaChat, type LineaChat } from "./pantallas/Chat";

const PAPEL = "#F5F4F0";
const TINTA = "#0E0E10";

function aparece(f: number, desde: number, sube = 24): React.CSSProperties {
  const t = prog(f, desde, 12);
  return { opacity: t, transform: `translateY(${(1 - t) * sube}px)` };
}

// 1 · Problema ----------------------------------------------------------------

function Problema() {
  const f = useCurrentFrame();
  const estilo: React.CSSProperties = { fontSize: 72, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.02em", textWrap: "balance", maxWidth: 1500 };
  return (
    <Fondo color={TINTA}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center", color: "#FFFFFF" }}>
        <div style={{ ...estilo, ...aparece(f, 6) }}>En Bolivia nadie entra a un link para reservar.</div>
        <div style={{ ...estilo, marginTop: 56, color: "var(--color-sobre-tinta-2)", ...aparece(f, 60) }}>Y el peluquero no sabe cuánto ganó hoy.</div>
      </AbsoluteFill>
    </Fondo>
  );
}

// 2 · Producto ----------------------------------------------------------------

const TRAMOS = [
  { desde: 0, hasta: 230 },
  { desde: 230, hasta: 440 },
  { desde: 440, hasta: 620 },
  { desde: 620, hasta: 740 },
  { desde: 740, hasta: 900 },
];

function Pantalla({ i, f, l }: { i: number; f: number; l: LocalVideo }) {
  const g = f - TRAMOS[i].desde;
  if (i === 0) return <ChatCliente f={g} l={l} />;
  if (i === 1) return <AppLlego f={g} l={l} />;
  if (i === 2) return <AppSinReserva f={g} l={l} />;
  if (i === 3) return <ChatDueno f={g} l={l} />;
  return <AppPlata f={g} l={l} />;
}

const TITULOS = ["Reservan por WhatsApp", "Él toca “Llegó”", "Ve su plata"];

function Producto({ l }: { l: LocalVideo }) {
  const f = useCurrentFrame();
  const actual = Math.max(0, TRAMOS.findIndex((t) => f >= t.desde && f < t.hasta));
  const entra = prog(f, TRAMOS[actual].desde, 8);
  const esChat = actual === 0 || actual === 3;
  const titulo = f < 230 ? 0 : f < 620 ? 1 : 2;
  const k = 1.15;
  return (
    <Fondo color={PAPEL}>
      <Entrada f={f}>
        <Telefono x={250} y={Math.round((1080 - ALTO_MARCO * k) / 2)} escala={k} barra={esChat ? "#008069" : PAPEL} barraOscura={esChat} hora={actual === 3 ? "20:05" : "15:20"}>
          <div className="relative h-full">
            {actual > 0 && entra < 1 && (
              <div className="absolute inset-0">
                <Pantalla i={actual - 1} f={f} l={l} />
              </div>
            )}
            <div className="absolute inset-0" style={{ opacity: actual > 0 ? entra : 1 }}>
              <Pantalla i={actual} f={f} l={l} />
            </div>
          </div>
        </Telefono>
        <div style={{ position: "absolute", left: 900, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 44 }}>
          {TITULOS.map((t, i) => {
            const encendido = i === titulo ? prog(f, i === 0 ? 0 : i === 1 ? 230 : 620, 10) : i === titulo - 1 ? 1 - prog(f, i === 0 ? 230 : 620, 10) : 0;
            return (
              <div key={t} style={{ fontSize: 56, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.02em", color: "var(--color-tinta)", opacity: 0.22 + 0.78 * encendido, transform: `translateX(${encendido * 12}px)` }}>
                <span style={{ color: encendido > 0.5 ? "var(--color-acento)" : undefined }}>{i + 1}</span> · {t}
              </div>
            );
          })}
        </div>
      </Entrada>
    </Fondo>
  );
}

// 3 · Fábrica ----------------------------------------------------------------

const CARLA = resolverLocal({ nombre: "Uñas Carla", rubro: "unas" });
const DENTAL = resolverLocal({ nombre: "Dental Sonrisa", rubro: "dentista" });

const ALTA = {
  rubro: 20,
  nombre: { desde: 40, cada: 3 },
  telefono: { desde: 80, cada: 3 },
  horario: 116,
  servicios: [150, 164, 178],
  crear: 248,
  sale: 256,
};

function estadoAlta(f: number): { e: EstadoAlta; datos: number } {
  const escrito = (t: string, d: { desde: number; cada: number }) => (f < d.desde ? "" : t.slice(0, Math.min(t.length, Math.floor((f - d.desde) / d.cada) + 1)));
  const nombre = escrito(CARLA.nombre, ALTA.nombre);
  const telefono = escrito("7000 0201", ALTA.telefono);
  const datos = [ALTA.rubro + 12, ALTA.nombre.desde + 32, ALTA.telefono.desde + 30, ALTA.horario + 26, ALTA.servicios[2] + 12].filter((c) => f >= c).length;
  const activo = f < ALTA.nombre.desde - 4 ? 1 : f < ALTA.telefono.desde - 4 ? 2 : f < ALTA.horario - 2 ? 3 : f < ALTA.servicios[0] - 2 ? 4 : f < ALTA.crear - 20 ? 5 : 0;
  return {
    datos,
    e: {
      rubro: "unas",
      eleccion: prog(f, ALTA.rubro, 10),
      nombre,
      telefono,
      horario: prog(f, ALTA.horario, 8),
      dias: [0, 1, 2, 3, 4, 5, 6].map((i) => (i < 6 ? prog(f, ALTA.horario + 6 + i * 3, 6) : 0)),
      servicios: CARLA.servicios.map((s, i) => ({ ...s, p: prog(f, ALTA.servicios[i], 8) })),
      activo,
      presionado: apretado(f, ALTA.crear),
      color: CARLA.color,
    },
  };
}

function lineasLocal(l: LocalVideo, segunda: string, t0: number, servicios = true): LineaChat[] {
  const lineas: LineaChat[] = [
    { tipo: "chip", texto: "Chat simulado · Datos de ejemplo", aviso: true },
    { tipo: "chip", texto: "Hoy" },
    { tipo: "out", texto: "hola", aparece: t0 },
    { tipo: "bot", saliente: primerMensaje({ ...l, segunda }), aparece: t0 + 8 },
  ];
  if (servicios) {
    lineas.push({ tipo: "out", texto: `Hoy ${l.primera}`, aparece: t0 + 18 }, { tipo: "bot", saliente: preguntaServicio(l), aparece: t0 + 28 });
  }
  return lineas;
}

function Fabrica() {
  const f = useCurrentFrame();
  const { e, datos } = estadoAlta(f);
  const sale = prog(f, ALTA.sale, 14);
  const viaje = prog(f, ALTA.sale, 26);
  const kPrev = 1.05;
  const k3 = 0.88;
  const anchoTres = 3 * ANCHO_MARCO * k3 + 2 * 90;
  const xCentro = (1920 - anchoTres) / 2 + ANCHO_MARCO * k3 + 90;
  const yTres = 186;
  // El celular de la vista previa va al centro y los otros dos salen de atrás.
  const telX = mezcla(1150, xCentro, viaje);
  const telY = mezcla(150, yTres, viaje);
  const telK = mezcla(kPrev, k3, viaje);
  const abre = prog(f, ALTA.sale + 18, 22);
  const nombreVista = e.nombre || "Tu local";
  const emojiVista = e.eleccion > 0.5 ? CARLA.emoji : "🏪";

  const carlaLineas: LineaChat[] = [
    { tipo: "chip", texto: f < ALTA.sale ? "Vista previa · Datos de ejemplo" : "Chat simulado · Datos de ejemplo", aviso: true },
    { tipo: "chip", texto: "Hoy" },
    { tipo: "out", texto: "hola", aparece: -100 },
    { tipo: "bot", saliente: primerMensaje({ nombre: nombreVista, emoji: emojiVista, primera: "16:00", segunda: "17:00" }), aparece: -100 },
    { tipo: "out", texto: "Hoy 16:00", aparece: ALTA.servicios[2] + 16 },
    {
      tipo: "bot",
      saliente: preguntaServicio({ pregunta: CARLA.pregunta, servicios: CARLA.servicios.filter((_, i) => f >= ALTA.servicios[i]) }),
      aparece: ALTA.servicios[2] + 26,
    },
  ];

  const lados = [
    { l: resolverLocal({ nombre: "Barbería Juan", rubro: "peluqueria" }), segunda: "17:30", dx: -(ANCHO_MARCO * k3 + 90), t0: ALTA.sale + 40 },
    { l: DENTAL, segunda: "16:30", dx: ANCHO_MARCO * k3 + 90, t0: ALTA.sale + 48 },
  ];
  const etiquetas = [lados[0].l, CARLA, DENTAL];

  return (
    <Fondo color={PAPEL}>
      <Entrada f={f}>
        {/* Formulario y contador */}
        <div style={{ position: "absolute", left: 190, top: 52, opacity: 1 - sale, transform: `translateX(${-60 * sale}px)` }}>
          <div className="flex items-center gap-4" style={{ height: 64 }}>
            <span className="text-[40px] leading-[48px] font-extrabold tracking-[-0.02em] text-tinta">Alta de un local</span>
            <span
              className="numeros rounded-full px-5 text-[30px] leading-[52px] font-extrabold text-white"
              style={{ background: "var(--color-tinta)", transform: `scale(${datos === 5 ? 1 + 0.08 * (1 - prog(f, ALTA.servicios[2] + 12, 12)) : 1})` }}
            >
              {datos} {datos === 1 ? "dato" : "datos"}
            </span>
          </div>
          <div style={{ marginTop: 22, transformOrigin: "0 0", transform: "scale(1.2)", position: "relative" }}>
            <div className="relative">
              <FormularioAlta e={e} />
              <DedoGuiado f={f} toques={[{ objetivo: "Crear local", toca: ALTA.crear }]} reposo={{ x: 470, y: 900 }} />
            </div>
          </div>
        </div>
        <div className="text-etiqueta uppercase text-tinta-2" style={{ position: "absolute", left: 1150, top: 112, width: ANCHO_MARCO * kPrev, textAlign: "center", fontSize: 18, opacity: 1 - sale }}>
          Vista previa
        </div>

        {/* Los otros dos locales salen de atrás del primero */}
        {lados.map((s, i) => {
          const a = prog(f, ALTA.sale + 18 + i * 4, 22);
          if (a <= 0) return null;
          return (
            <Telefono key={s.l.nombre} x={xCentro + s.dx * a} y={yTres} escala={k3} barra="#008069" barraOscura opacidad={Math.min(1, a * 3)}>
              <PantallaChat f={f} emoji={s.l.emoji} nombre={s.l.nombre} lineas={lineasLocal(s.l, s.segunda, s.t0)} />
            </Telefono>
          );
        })}
        <Telefono x={telX} y={telY} escala={telK} barra="#008069" barraOscura>
          <PantallaChat f={f} emoji={emojiVista} nombre={nombreVista} lineas={carlaLineas} />
        </Telefono>

        {/* Título y etiquetas de color */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, textAlign: "center", fontSize: 56, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.02em", color: "var(--color-tinta)", ...aparece(f, ALTA.sale + 34) }}>
          Un motor. Cualquier negocio con turnos.
        </div>
        {abre > 0 &&
          etiquetas.map((l, i) => {
            const x = xCentro + (i - 1) * (ANCHO_MARCO * k3 + 90);
            return (
              <div key={l.nombre} style={{ position: "absolute", left: x, width: ANCHO_MARCO * k3, top: yTres + ALTO_MARCO * k3 + 26, display: "flex", justifyContent: "center", ...aparece(f, ALTA.sale + 44 + i * 6, 12) }}>
                <span className="inline-flex h-14 items-center gap-2 rounded-full px-6 text-[24px] font-bold text-white" style={{ background: l.color }}>
                  <span>{l.emoji}</span>
                  {l.nombre}
                </span>
              </div>
            );
          })}
      </Entrada>
    </Fondo>
  );
}

// 4 · Control ----------------------------------------------------------------

function Control() {
  const f = useCurrentFrame();
  return (
    <Fondo color={PAPEL}>
      <Entrada f={f}>
        <div style={{ position: "absolute", left: 160, top: 64, fontSize: 56, lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.02em", color: "var(--color-tinta)" }}>
          Sabemos quién lo usa y a quién cobrarle.
        </div>
        <div style={{ position: "absolute", left: 160, top: 170 }}>
          <TablaBetas f={f} />
        </div>
      </Entrada>
    </Fondo>
  );
}

// 5 · Cierre ----------------------------------------------------------------

function CierreV2() {
  const f = useCurrentFrame();
  return (
    <Fondo color={TINTA}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", color: "#FFFFFF", textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 24, ...aparece(f, 4) }}>
          <Monto valor={50} tamano={150} />
          <span style={{ fontSize: 84, fontWeight: 800, letterSpacing: "-0.02em" }}>al mes.</span>
        </div>
        <div style={{ marginTop: 40, fontSize: 52, lineHeight: 1.15, fontWeight: 700, color: "var(--color-sobre-tinta-2)", ...aparece(f, 24) }}>
          Meta: 5 pagando antes del 1 de enero.
        </div>
        <div style={{ marginTop: 90, fontSize: 40, fontWeight: 800, letterSpacing: "-0.01em", ...aparece(f, 44) }}>Capitán Turnos</div>
      </AbsoluteFill>
    </Fondo>
  );
}

// ---------------------------------------------------------------------------

export function LaMaquina() {
  const juan = resolverLocal({ nombre: "Barbería Juan", rubro: "peluqueria" });
  return (
    <AbsoluteFill className="lienzo" style={{ background: TINTA, "--acento": juan.color } as React.CSSProperties}>
      <Sequence durationInFrames={150} name="1 · Problema">
        <Problema />
      </Sequence>
      <Sequence from={150} durationInFrames={900} name="2 · Producto">
        <Producto l={juan} />
      </Sequence>
      <Sequence from={1050} durationInFrames={450} name="3 · Fábrica">
        <Fabrica />
      </Sequence>
      <Sequence from={1500} durationInFrames={180} name="4 · Control">
        <Control />
      </Sequence>
      <Sequence from={1680} durationInFrames={120} name="5 · Cierre">
        <CierreV2 />
      </Sequence>
    </AbsoluteFill>
  );
}

