// Datos del video. Todo es de ejemplo (nombres, montos, horarios).
// El vocabulario, los servicios y los colores salen de la plantilla de rubro
// de la app (src/engine/verticales.ts), así el video habla igual que el bot.
import { acentoLegible, bs, cantidad, sugerirNombreCorto, tituloBotonServicio } from "../../src/engine/formato";
import type { Rubro, Saliente } from "../../src/engine/tipos";
import { VERTICALES } from "../../src/engine/verticales";

export interface ServicioVideo {
  nombre: string;
  precio: number;
}

/** Props de V1 "Un toque". Solo `nombre` es obligatorio; el resto sale del rubro. */
export type PropsLocal = {
  nombre: string;
  rubro?: Rubro;
  color?: string;
  emoji?: string;
  servicios?: ServicioVideo[];
  /** Nombre del dueño. Se acepta por compatibilidad con la config del local; hoy no aparece en pantalla. */
  dueno?: string;
  /** Cliente ficticio que reserva en el video. */
  cliente?: string;
};

/** Guion por rubro: horarios que ofrece el bot y la reserva que viene después. */
const GUION: Record<Rubro, { cliente: string; segunda: string; siguiente: string; despues: string; base: number }> = {
  peluqueria: { cliente: "Luis", segunda: "17:30", siguiente: "Marco", despues: "17:30", base: 7 },
  unas: { cliente: "Andrea", segunda: "18:00", siguiente: "Valeria", despues: "18:00", base: 4 },
  dentista: { cliente: "Luis", segunda: "17:30", siguiente: "Marco", despues: "17:30", base: 5 },
};

export interface LocalVideo {
  nombre: string;
  rubro: Rubro;
  color: string;
  emoji: string;
  servicios: ServicioVideo[];
  unidad: string;
  unidades: string;
  pregunta: string;
  cliente: string;
  primera: string;
  segunda: string;
  siguiente: { nombre: string; hora: string; servicio: ServicioVideo };
  /** Primera fila de "Más tarde" cuando el siguiente ya pasó a SIGUE. */
  libreDespues: string;
  base: { cantidad: number; monto: number };
}

export function resolverLocal(p: PropsLocal): LocalVideo {
  const rubro: Rubro = p.rubro && p.rubro in VERTICALES ? p.rubro : "peluqueria";
  const v = VERTICALES[rubro];
  const g = GUION[rubro];
  const servicios =
    p.servicios && p.servicios.length > 0
      ? p.servicios.map((s) => ({ nombre: s.nombre, precio: Math.round(Number(s.precio) || 0) }))
      : v.serviciosBase.map(([nombre, precio]) => ({ nombre, precio }));
  const cantidadBase = g.base;
  let montoBase = 0;
  for (let i = 0; i < cantidadBase; i++) montoBase += servicios[i % servicios.length].precio;
  return {
    nombre: p.nombre?.trim() || "Barbería Juan",
    rubro,
    color: acentoLegible(p.color || v.color),
    emoji: p.emoji || v.emoji,
    servicios,
    unidad: v.unidad,
    unidades: v.unidades,
    pregunta: v.pregunta,
    cliente: p.cliente?.trim() || g.cliente,
    primera: "16:00",
    segunda: g.segunda,
    siguiente: { nombre: g.siguiente, hora: "17:00", servicio: servicios[1 % servicios.length] },
    libreDespues: g.despues,
    base: { cantidad: cantidadBase, monto: montoBase },
  };
}

// ---------- Mensajes del bot (los mismos textos del motor, sección 5.1) ----------

export function botonServicio(s: ServicioVideo): string {
  return tituloBotonServicio(sugerirNombreCorto(s.nombre, s.precio), s.precio);
}

export function primerMensaje(l: { nombre: string; emoji: string; primera: string; segunda: string }): Saliente {
  return {
    tipo: "botones",
    texto: `${l.nombre} ${l.emoji}\n¿Cuándo vienes?`,
    botones: [
      { id: "h1", titulo: `Hoy ${l.primera}` },
      { id: "h2", titulo: `Hoy ${l.segunda}` },
      { id: "otra", titulo: "Otra hora" },
    ],
  };
}

export function preguntaServicio(l: { pregunta: string; servicios: ServicioVideo[] }): Saliente {
  return {
    tipo: "botones",
    texto: l.pregunta,
    botones: l.servicios.slice(0, 3).map((s, i) => ({ id: `s${i}`, titulo: botonServicio(s) })),
  };
}

export function confirmacion(l: LocalVideo): Saliente {
  const s = l.servicios[0];
  return {
    tipo: "texto",
    texto: `Listo, ${l.cliente} ✅\nHoy ${l.primera} · ${s.nombre} · ${bs(s.precio)}\nSi no puedes venir, escribe "cancelar".`,
  };
}

export function subtituloPlata(l: LocalVideo, extra: number): string {
  return `${cantidad(l.base.cantidad + extra, l.unidad, l.unidades)} · 1 no vino`;
}

export function resumenNoche(l: LocalVideo): string {
  const s = l.servicios[0];
  return `Hoy hiciste ${bs(l.base.monto + 2 * s.precio)} con ${cantidad(l.base.cantidad + 2, l.unidad, l.unidades)}.`;
}

export { bs, cantidad };
