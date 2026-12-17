// Ayudas para armar contextos de prueba.
import { ocupadosDe, type Bloqueo } from "../agenda";
import { msDeClaveYHora, MINUTO } from "../tiempo";
import { ESTADO_INICIAL, type Contexto, type EstadoConv, type Horario, type LocalCtx, type Reserva, type Rubro, type Servicio } from "../tipos";
import { VERTICALES } from "../verticales";
import { responder } from "../motor";
import { validarSaliente } from "../limites";
import type { Entrante, Resultado } from "../tipos";

export const HORARIO: Horario = {
  lun: ["09:00", "20:00"], mar: ["09:00", "20:00"], mie: ["09:00", "20:00"], jue: ["09:00", "20:00"],
  vie: ["09:00", "20:00"], sab: ["09:00", "20:00"], dom: null,
};

// Viernes 18 de diciembre de 2026 (el día del demo).
export const DIA = "2026-12-18";
export const a = (hhmm: string, dia = DIA) => msDeClaveYHora(dia, hhmm);

export function local(rubro: Rubro = "peluqueria", servicios?: [string, string, number][]): LocalCtx {
  const v = VERTICALES[rubro];
  const lista: Servicio[] = (servicios ?? v.serviciosBase.map(([n, p]) => [n, n.replace(/ y /g, "+"), p] as [string, string, number]))
    .map(([nombre, nombreCorto, precioBs], i) => ({ id: i + 1, nombre, nombreCorto, precioBs, duracionMin: v.duracionMin, orden: i }));
  return {
    slug: rubro === "peluqueria" ? "barberia-juan" : rubro,
    nombre: rubro === "peluqueria" ? "Barbería Juan" : rubro === "unas" ? "Uñas Carla" : "Dental Sonrisa",
    rubro, emoji: v.emoji, unidad: v.unidad, unidades: v.unidades, pregunta: v.pregunta,
    nombreDueno: rubro === "peluqueria" ? "Juan" : rubro === "unas" ? "Carla" : "Paola",
    telefonoDueno: "+591 70000001", zona: "America/La_Paz", horario: HORARIO, duracionMin: v.duracionMin, servicios: lista,
  };
}

let siguienteId = 100;
export function reserva(inicio: number, servicioId = 1, extra: Partial<Reserva> = {}): Reserva {
  return {
    id: siguienteId++, inicio, fin: inicio + 30 * MINUTO, servicioId, precioBs: 20, estado: "reservada", origen: "bot",
    nombre: "Marco", telefono: "+591 70000102", creado: inicio - 5 * 60 * MINUTO, ...extra,
  };
}

/** El día del demo: 17:00 Marco, 18:30 Dani, 16:30 bloqueado. */
export function agendaDemo(): { reservas: Reserva[]; bloqueos: Bloqueo[] } {
  return {
    reservas: [reserva(a("17:00"), 2, { precioBs: 30 }), reserva(a("18:30"), 1, { nombre: "Dani", telefono: "+591 70000104", origen: "peluquero" })],
    bloqueos: [{ id: 1, inicio: a("16:30"), fin: a("17:00"), motivo: "Ocupado" }],
  };
}

export function ctx(opciones: {
  ahora?: number; rubro?: Rubro; local?: LocalCtx; nombre?: string; telefono?: string; habitual?: number | null;
  reservaPropia?: Reserva | null; reservas?: Reserva[]; bloqueos?: Bloqueo[];
} = {}): Contexto {
  const demo = agendaDemo();
  const reservas = opciones.reservas ?? demo.reservas;
  const bloqueos = opciones.bloqueos ?? demo.bloqueos;
  const propia = opciones.reservaPropia ?? null;
  const todas = propia ? [...reservas, propia] : reservas;
  return {
    ahora: opciones.ahora ?? a("15:20"),
    local: opciones.local ?? local(opciones.rubro),
    cliente: {
      telefono: opciones.telefono ?? "+591 70000103",
      nombre: opciones.nombre ?? "Andrea",
      servicioHabitualId: opciones.habitual ?? null,
      reserva: propia,
    },
    ocupados: ocupadosDe(todas, bloqueos),
  };
}

export const texto = (t: string): Entrante => ({ tipo: "texto", texto: t });
export const boton = (id: string, titulo = id): Entrante => ({ tipo: "boton", id, titulo });

/** Corre el motor validando los límites de WhatsApp en cada saliente. */
export function paso(estado: EstadoConv | null, entrante: Entrante, c: Contexto): Resultado {
  const r = responder(estado ?? ESTADO_INICIAL, entrante, c);
  for (const s of r.salientes) validarSaliente(s);
  return r;
}

export function botones(r: Resultado): string[] {
  const s = r.salientes[r.salientes.length - 1];
  if (s.tipo === "botones") return s.botones.map((b) => b.titulo);
  if (s.tipo === "lista") return s.secciones.flatMap((x) => x.filas.map((f) => `${x.titulo} ${f.titulo}`));
  return [];
}

export function ids(r: Resultado): string[] {
  const s = r.salientes[r.salientes.length - 1];
  if (s.tipo === "botones") return s.botones.map((b) => b.id);
  if (s.tipo === "lista") return s.secciones.flatMap((x) => x.filas.map((f) => f.id));
  return [];
}

export function cuerpo(r: Resultado): string {
  const s = r.salientes[r.salientes.length - 1];
  return s.tipo === "contacto" ? s.texto : s.texto;
}
