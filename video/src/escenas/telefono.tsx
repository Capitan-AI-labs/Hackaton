// Lo que se ve dentro del celular en cada momento del guion (12.3). Son
// funciones del cuadro: V1 las usa a tamaño completo y V2 las reutiliza.
import { cantidad } from "../../../src/engine/formato";
import { Barras, Cifras, Comparacion, type BarraVista } from "../../../src/ui/plata";
import { BarraPestanas, Encabezado, Etiqueta, SelectorSegmentado } from "../../../src/ui/basicos";
import { Monto } from "../../../src/ui/Monto";
import { lineal, prog, pulso } from "../comun/anim";
import { apretado, DedoGuiado } from "../comun/Dedo";
import { botonServicio, bs, confirmacion, preguntaServicio, primerMensaje, resumenNoche, subtituloPlata, type LocalVideo } from "../datos";
import { PantallaChat, type LineaChat } from "../pantallas/Chat";
import { PantallaHoy, type FilaVista, type TarjetaVista } from "../pantallas/Hoy";

// ---------------------------------------------------------------------------
// 2 · El cliente reserva por chat (dos toques)
// ---------------------------------------------------------------------------

export const CHAT = { envia: 34, toque1: 80, toque2: 140, listo: 167 };

export function ChatCliente({ f, l }: { f: number; l: LocalVideo }) {
  const s0 = l.servicios[0];
  const lineas: LineaChat[] = [
    { tipo: "chip", texto: "Chat simulado · Datos de ejemplo", aviso: true },
    { tipo: "chip", texto: "Hoy" },
    { tipo: "out", texto: "hola", aparece: CHAT.envia },
    { tipo: "bot", saliente: primerMensaje(l), escribiendo: 38, aparece: 53, toque: { id: "h1", toca: CHAT.toque1 } },
    { tipo: "out", texto: `Hoy ${l.primera}`, aparece: CHAT.toque1 + 8 },
    { tipo: "bot", saliente: preguntaServicio(l), escribiendo: 92, aparece: 107, toque: { id: "s0", toca: CHAT.toque2 } },
    { tipo: "out", texto: botonServicio(s0), aparece: CHAT.toque2 + 8 },
    { tipo: "bot", saliente: confirmacion(l), escribiendo: 152, aparece: CHAT.listo },
  ];
  return (
    <PantallaChat f={f} emoji={l.emoji} nombre={l.nombre} lineas={lineas} escribe={{ texto: "hola", desde: 14, envia: CHAT.envia }}>
      <DedoGuiado
        f={f}
        toques={[
          { objetivo: `Hoy ${l.primera}`, toca: CHAT.toque1 },
          { objetivo: botonServicio(s0), toca: CHAT.toque2 },
        ]}
      />
    </PantallaChat>
  );
}

// ---------------------------------------------------------------------------
// 3 · Le cae la reserva y toca "Llegó"
// ---------------------------------------------------------------------------

export const LLEGO = { cae: 22, toca: 100 };

function tarjetaSiguiente(l: LocalVideo): Omit<TarjetaVista, "clave"> {
  const s = l.siguiente;
  return { etiqueta: `SIGUE · ${s.hora}`, nombre: s.nombre, detalle: `${s.servicio.nombre} · ${bs(s.servicio.precio)}` };
}

function filaSiguiente(l: LocalVideo): Omit<FilaVista, "clave" | "g"> {
  const s = l.siguiente;
  return { hora: s.hora, tipo: "reserva", nombre: s.nombre, servicio: s.servicio.nombre, precio: s.servicio.precio };
}

/** Acercamiento suave al número: 1 → 1,15 (12.3). */
export function zoomLlego(f: number): number {
  return 1 + 0.15 * prog(f, LLEGO.toca + 6, 30);
}

export function AppLlego({ f, l }: { f: number; l: LocalVideo }) {
  const { cae, toca } = LLEGO;
  const s0 = l.servicios[0];
  const rodando = f >= toca + 6;

  // La reserva nueva cae en SIGUE (resorte) con el aro de color; se va a la derecha al tocar "Llegó".
  const caida = prog(f, cae, 10);
  const vaSale = prog(f, toca + 2, 7);
  const tarjetas: TarjetaVista[] = [
    {
      clave: "siguiente",
      ...tarjetaSiguiente(l),
      opacidad: f < toca + 10 ? 1 - prog(f, cae, 7) : prog(f, toca + 10, 7),
      escala: f < toca + 10 ? 1 - 0.02 * prog(f, cae, 7) : 1,
      y: f < toca + 10 ? 0 : 24 * (1 - prog(f, toca + 10, 7)),
    },
  ];
  if (f >= cae) {
    tarjetas.push({
      clave: "nueva",
      etiqueta: `SIGUE · ${l.primera}`,
      nombre: l.cliente,
      detalle: `${s0.nombre} · ${bs(s0.precio)}`,
      opacidad: Math.min(prog(f, cae, 6), 1 - vaSale),
      y: -28 * (1 - caida),
      x: 328 * vaSale,
      anillo: 1 - lineal(f, cae + 8, 36),
      presionado: apretado(f, toca) ? "llego" : null,
    });
  }

  const filas: FilaVista[] = [
    { clave: "libre", hora: l.primera, tipo: "libre", g: 1 - prog(f, cae, 8) },
    { clave: "siguiente", ...filaSiguiente(l), g: Math.min(prog(f, cae + 4, 8), 1 - prog(f, toca + 8, 8)) },
    { clave: "despues", hora: l.libreDespues, tipo: "libre" },
  ];

  const aviso =
    f >= toca + 4
      ? { texto: `${l.cliente} llegó · ${bs(s0.precio)}`, accion: "Deshacer", p: prog(f, toca + 4, 7) }
      : { texto: `Nueva reserva: ${l.cliente}, ${l.primera}`, p: prog(f, cae + 2, 7) * (1 - prog(f, 84, 6)) };

  return (
    <PantallaHoy
      nombre={l.nombre}
      color={l.color}
      monto={{ valor: rodando ? l.base.monto + s0.precio : l.base.monto, desde: l.base.monto, progreso: prog(f, toca + 6, 18), escala: pulso(f, toca + 6) }}
      subtitulo={subtituloPlata(l, rodando ? 1 : 0)}
      tarjetas={tarjetas}
      filas={filas}
      aviso={aviso}
      servicios={l.servicios}
    >
      <DedoGuiado f={f} toques={[{ objetivo: "Llegó", toca }]} />
    </PantallaHoy>
  );
}

// ---------------------------------------------------------------------------
// 4 · Llegó sin reserva: [+ Cliente] → servicio
// ---------------------------------------------------------------------------

export const SIN_RESERVA = { cliente: 40, servicio: 88 };

export function AppSinReserva({ f, l }: { f: number; l: LocalVideo }) {
  const { cliente, servicio } = SIN_RESERVA;
  const s0 = l.servicios[0];
  const suma = servicio + 14;
  const rodando = f >= suma;
  const montoAntes = l.base.monto + s0.precio;
  const hojaP = Math.min(prog(f, cliente + 4, 7), 1 - prog(f, servicio + 6, 7));
  return (
    <PantallaHoy
      nombre={l.nombre}
      color={l.color}
      monto={{ valor: rodando ? montoAntes + s0.precio : montoAntes, desde: montoAntes, progreso: prog(f, suma, 18), escala: pulso(f, suma) }}
      subtitulo={subtituloPlata(l, rodando ? 2 : 1)}
      tarjetas={[{ clave: "siguiente", ...tarjetaSiguiente(l) }]}
      filas={[{ clave: "despues", hora: l.libreDespues, tipo: "libre" }]}
      aviso={f >= servicio + 10 ? { texto: `Cliente sin reserva · ${bs(s0.precio)}`, accion: "Deshacer", p: prog(f, servicio + 10, 7) } : null}
      hoja={{ p: hojaP, presionado: apretado(f, servicio) ? 0 : null }}
      servicios={l.servicios}
      presionadoCliente={apretado(f, cliente)}
    >
      <DedoGuiado
        f={f}
        toques={[
          { objetivo: "+ Cliente", toca: cliente },
          { objetivo: "servicio-0", toca: servicio },
        ]}
      />
    </PantallaHoy>
  );
}

// ---------------------------------------------------------------------------
// 5 · La noche: lo que le llega al peluquero (V2, dentro del celular)
// ---------------------------------------------------------------------------

export function ChatDueno({ f, l }: { f: number; l: LocalVideo }) {
  const lineas: LineaChat[] = [
    { tipo: "chip", texto: "Lo que le llega al peluquero · Datos de ejemplo", aviso: true },
    { tipo: "chip", texto: "Hoy" },
    { tipo: "bot", saliente: { tipo: "texto", texto: `Nueva reserva: ${l.cliente}, hoy ${l.primera}, ${l.servicios[0].nombre.toLowerCase()} ${bs(l.servicios[0].precio)}` }, aparece: -100, hora: "15:20" },
    { tipo: "bot", saliente: { tipo: "texto", texto: resumenNoche(l) }, escribiendo: 6, aparece: 22 },
  ];
  return <PantallaChat f={f} emoji={l.emoji} nombre="Capitán Turnos" lineas={lineas} hora="20:05" />;
}

// ---------------------------------------------------------------------------
// Mi plata (V2, "Ve su plata")
// ---------------------------------------------------------------------------

export function semanaDe(l: LocalVideo): { barras: BarraVista[]; total: number; cantidadTotal: number } {
  const nHoy = l.base.cantidad + 2;
  const hoy = l.base.monto + 2 * l.servicios[0].precio;
  const precio = Math.max(1, Math.round(hoy / nHoy));
  // Lunes a jueves de ejemplo (el martes flojo) y hoy viernes con lo del video.
  // Con Barbería Juan da lo mismo que "Mi plata" de la app después del demo:
  // 9, 4, 10 y 11 cortes → Bs 860 y 43 cortes en la semana.
  const factores = [9 / 9, 4 / 9, 10 / 9, 11 / 9];
  const dias = ["Lunes", "Martes", "Miércoles", "Jueves"];
  const etiquetas = ["L", "M", "X", "J"];
  let cantidadTotal = nHoy;
  const barras: BarraVista[] = factores.map((k, i) => {
    const n = Math.max(1, Math.round(nHoy * k));
    cantidadTotal += n;
    const monto = n * precio;
    return { etiqueta: etiquetas[i], monto, estado: "pasado", detalle: `${dias[i]} · ${bs(monto)} · ${cantidad(n, l.unidad, l.unidades)}` };
  });
  barras.push({ etiqueta: "V", monto: hoy, estado: "actual", detalle: `Viernes · ${bs(hoy)} · ${cantidad(nHoy, l.unidad, l.unidades)}` });
  barras.push({ etiqueta: "S", monto: 0, estado: "futuro", detalle: "Sábado" }, { etiqueta: "D", monto: 0, estado: "futuro", detalle: "Domingo" });
  return { barras, total: barras.reduce((a, b) => a + b.monto, 0), cantidadTotal };
}

export function AppPlata({ f, l }: { f: number; l: LocalVideo }) {
  const { barras, total, cantidadTotal } = semanaDe(l);
  const unidades = l.unidades.toUpperCase();
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-papel" style={{ "--acento": l.color } as React.CSSProperties}>
      <Encabezado nombre={l.nombre} ejemplo sonido={true} />
      <main className="min-h-0 flex-1 overflow-hidden px-4 pt-1">
        <SelectorSegmentado
          opciones={[
            { valor: "hoy", texto: "Hoy" },
            { valor: "semana", texto: "Semana" },
            { valor: "mes", texto: "Mes" },
          ]}
          valor="semana"
        />
        <Etiqueta className="mt-6 text-tinta-2">Esta semana</Etiqueta>
        <div className="mt-1 text-tinta">
          <Monto valor={total} tamano="secundario" />
        </div>
        <div className="mt-1">
          <Comparacion texto={`↑ ${bs(total - Math.round((total * 0.85) / 10) * 10)} más que la semana pasada`} tono="sube" />
        </div>
        <Barras barras={barras} progreso={lineal(f, 2, 19)} style={{ marginTop: 8 }} />
        <div className="mt-4">
          <Cifras
            items={[
              { valor: cantidadTotal, etiqueta: unidades },
              { valor: 3, etiqueta: "NO VINIERON" },
              { valor: 7, etiqueta: "SIN RESERVA" },
            ]}
          />
        </div>
        <p className="text-cuerpo mt-4 text-tinta" style={{ opacity: prog(f, 20, 8) }}>
          Tu martes está flojo.
        </p>
      </main>
      <BarraPestanas activa="plata" />
    </div>
  );
}
