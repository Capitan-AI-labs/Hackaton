// Tipos del motor. Nada aquí sabe de Next, de la base de datos ni del canal.

import type { ClaveDia, DiaClave } from "./tiempo";

// ---------- Mensajes ----------

export interface Boton {
  id: string;
  titulo: string;
}

export interface FilaLista {
  id: string;
  titulo: string;
  descripcion?: string;
}

export interface SeccionLista {
  titulo: string;
  filas: FilaLista[];
}

export type Saliente =
  | { tipo: "texto"; texto: string }
  | { tipo: "botones"; texto: string; botones: Boton[] }
  | { tipo: "lista"; texto: string; boton: string; secciones: SeccionLista[] }
  | { tipo: "contacto"; texto: string; nombre: string; telefono: string };

export type Entrante =
  | { tipo: "texto"; texto: string }
  | { tipo: "boton"; id: string; titulo: string }
  | { tipo: "lista"; id: string; titulo: string };

// ---------- Local ----------

export type Horario = Record<DiaClave, [string, string] | null>;

export type Rubro = "peluqueria" | "unas" | "dentista";

export interface Servicio {
  id: number;
  nombre: string;
  nombreCorto: string;
  precioBs: number;
  duracionMin: number;
  orden: number;
}

export interface Vertical {
  emoji: string;
  nombre: string; // "Peluquería"
  unidad: string; // "corte"
  unidades: string; // "cortes"
  pregunta: string; // "¿Qué te hacemos?"
  serviciosBase: [string, number][];
  duracionMin: number;
  color: string;
}

export interface LocalCtx {
  slug: string;
  nombre: string;
  rubro: Rubro;
  emoji: string;
  unidad: string;
  unidades: string;
  pregunta: string;
  nombreDueno: string;
  telefonoDueno: string;
  zona: string;
  horario: Horario;
  duracionMin: number;
  servicios: Servicio[];
}

// ---------- Reservas ----------

export type EstadoReserva = "reservada" | "confirmada" | "llego" | "no_vino" | "cancelada";
export type OrigenReserva = "bot" | "peluquero" | "sin_reserva";

export interface Reserva {
  id: number;
  inicio: number;
  fin: number;
  servicioId: number | null;
  precioBs: number;
  estado: EstadoReserva;
  origen: OrigenReserva;
  nombre: string | null;
  telefono: string | null;
  creado: number;
}

export interface Intervalo {
  inicio: number;
  fin: number;
}

// ---------- Conversación ----------

export type Paso = "libre" | "hora" | "servicio" | "siempre" | "reserva";

export interface EstadoConv {
  paso: Paso;
  hora: number | null;
  servicioId: number | null;
  /** Reserva que se está cambiando de hora. */
  cambiando: number | null;
  /** Horario propuesto en "¿Lo de siempre?". */
  propuesta: number | null;
  /** Horarios ofrecidos en el último mensaje (para no repetirlos en [Otra hora]). */
  ofrecidos: number[];
}

export const ESTADO_INICIAL: EstadoConv = { paso: "libre", hora: null, servicioId: null, cambiando: null, propuesta: null, ofrecidos: [] };

export interface ClienteCtx {
  telefono: string;
  nombre: string;
  /** Servicio de "lo de siempre"; null si nunca vino. */
  servicioHabitualId: number | null;
  /** Reserva activa (reservada o confirmada) a futuro, si tiene. */
  reserva: Reserva | null;
}

export interface Contexto {
  ahora: number;
  local: LocalCtx;
  cliente: ClienteCtx;
  /** Todo lo que ocupa la agenda: reservas activas y bloqueos. */
  ocupados: Intervalo[];
}

export type Efecto =
  | {
      tipo: "crear_reserva";
      inicio: number;
      fin: number;
      servicioId: number;
      precioBs: number;
      nombre: string;
      telefono: string;
    }
  | { tipo: "mover_reserva"; reservaId: number; inicio: number; fin: number }
  | { tipo: "cancelar_reserva"; reservaId: number }
  | { tipo: "confirmar_reserva"; reservaId: number }
  | { tipo: "avisar_dueno"; texto: string }
  | { tipo: "evento"; nombre: "no_entendido" | "pidio_contacto" };

export interface Resultado {
  estado: EstadoConv;
  salientes: Saliente[];
  efectos: Efecto[];
}

export type { ClaveDia };
