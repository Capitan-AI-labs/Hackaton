// Formas de los datos que viajan entre el servidor y las pantallas.

import type { Bloqueo } from "@/engine/agenda";
import type { Plata } from "@/engine/plata";
import type { Horario, Reserva, Rubro, Saliente, Entrante, Servicio } from "@/engine/tipos";

export interface LocalVista {
  slug: string;
  nombre: string;
  rubro: Rubro;
  emoji: string;
  color: string;
  unidad: string;
  unidades: string;
  nombreDueno: string;
  telefonoDueno: string;
  zona: string;
  horario: Horario;
  duracionMin: number;
  servicios: Servicio[];
  ejemplo: boolean;
  demo: boolean;
}

export interface EstadoApp {
  /** Cambia si el local se vuelve a crear (Reiniciar demo): lo guardado antes ya no vale. */
  epoca: string;
  /** Crece con cada cambio del local: una respuesta vieja nunca pisa una nueva. */
  version: number;
  /** "Ahora" del local (reloj de demo si corresponde) al armar la respuesta. */
  ahora: number;
  /** Date.now() del servidor al armar la respuesta: el celular avanza el reloj desde ahí. */
  real: number;
  local: LocalVista;
  /** Reservas de hoy (cualquier estado). */
  reservas: Reserva[];
  bloqueos: Bloqueo[];
  plata: Plata;
  /** Id de la primera reserva por bot de la historia del local (para el 🎉). */
  primeraBotId: number | null;
  /** Link del QR del local. */
  urlQr: string;
}

export interface MensajeChat {
  id: number;
  direccion: "in" | "out";
  cuerpo: Saliente | Entrante;
  creado: number;
}

export interface EstadoChat {
  local: Pick<LocalVista, "slug" | "nombre" | "emoji" | "color" | "nombreDueno" | "demo" | "ejemplo">;
  telefono: string;
  mensajes: MensajeChat[];
  ahora: number;
  real: number;
}

/** Acciones del peluquero desde la app (todas se pueden deshacer). */
export type AccionApp =
  | { tipo: "llego"; id: number }
  | { tipo: "no_vino"; id: number }
  | { tipo: "cancelar"; id: number }
  | { tipo: "restaurar"; id: number; estado: Reserva["estado"] }
  | { tipo: "sin_reserva"; servicioId: number }
  | { tipo: "borrar"; id: number }
  | { tipo: "anotar"; inicio: number; servicioId: number; nombre: string }
  | { tipo: "bloquear"; inicio: number; fin: number }
  | { tipo: "desbloquear"; id: number }
  | { tipo: "precio"; servicioId: number; precioBs: number };

export interface RespuestaAccion {
  ok: boolean;
  /** Id creado (sin_reserva, anotar, bloquear). */
  id?: number;
  error?: string;
  estado: EstadoApp | null;
}
