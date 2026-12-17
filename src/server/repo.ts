// Lecturas y escrituras de la base. SQL directo, sin lógica de negocio:
// las reglas viven en el motor (src/engine).

import type { Bloqueo } from "@/engine/agenda";
import type { ClienteCtx, Entrante, EstadoConv, LocalCtx, Reserva, Saliente, Servicio } from "@/engine/tipos";
import { vertical } from "@/engine/verticales";
import type { DB } from "./db";
import type { FilaLocal } from "./locales";

// ---------------------------------------------------------------------------
// Locales
// ---------------------------------------------------------------------------

export function localPorSlug(d: DB, slug: string): FilaLocal | null {
  return (d.prepare("SELECT * FROM tenants WHERE slug = ?").get(slug) as FilaLocal | undefined) ?? null;
}

export function localPorId(d: DB, id: number): FilaLocal | null {
  return (d.prepare("SELECT * FROM tenants WHERE id = ?").get(id) as FilaLocal | undefined) ?? null;
}

export function todosLosLocales(d: DB): FilaLocal[] {
  return d.prepare("SELECT * FROM tenants ORDER BY id").all() as FilaLocal[];
}

export function serviciosDe(d: DB, tenantId: number): Servicio[] {
  return d
    .prepare(
      `SELECT id, nombre, nombre_corto AS nombreCorto, precio_bs AS precioBs, duracion_min AS duracionMin, orden
       FROM services WHERE tenant_id = ? AND activo = 1 ORDER BY orden, id`,
    )
    .all(tenantId) as Servicio[];
}

export function localCtx(d: DB, fila: FilaLocal): LocalCtx {
  const v = vertical(fila.rubro);
  return {
    slug: fila.slug,
    nombre: fila.nombre,
    rubro: fila.rubro,
    emoji: v.emoji,
    unidad: v.unidad,
    unidades: v.unidades,
    pregunta: v.pregunta,
    nombreDueno: fila.nombre_dueno || "el dueño",
    telefonoDueno: fila.telefono_dueno,
    zona: fila.zona_horaria,
    horario: JSON.parse(fila.horario_json),
    duracionMin: fila.duracion_min,
    servicios: serviciosDe(d, fila.id),
  };
}

// ---------------------------------------------------------------------------
// Reservas y bloqueos
// ---------------------------------------------------------------------------

const SQL_RESERVA = `
  SELECT a.id, a.inicio, a.fin, a.service_id AS servicioId, a.precio_bs AS precioBs, a.estado, a.origen,
         COALESCE(a.nombre_cliente, c.nombre) AS nombre, c.telefono AS telefono, a.creado
  FROM appointments a LEFT JOIN clients c ON c.id = a.client_id`;

export function reservasEntre(d: DB, tenantId: number, desde: number, hasta: number): Reserva[] {
  return d
    .prepare(`${SQL_RESERVA} WHERE a.tenant_id = ? AND a.inicio >= ? AND a.inicio < ? ORDER BY a.inicio, a.id`)
    .all(tenantId, desde, hasta) as Reserva[];
}

export function reservaPorId(d: DB, tenantId: number, id: number): Reserva | null {
  return (d.prepare(`${SQL_RESERVA} WHERE a.tenant_id = ? AND a.id = ?`).get(tenantId, id) as Reserva | undefined) ?? null;
}

export function bloqueosEntre(d: DB, tenantId: number, desde: number, hasta: number): Bloqueo[] {
  return d
    .prepare("SELECT id, inicio, fin, motivo FROM blocks WHERE tenant_id = ? AND fin > ? AND inicio < ? ORDER BY inicio")
    .all(tenantId, desde, hasta) as Bloqueo[];
}

export interface NuevaCita {
  clientId?: number | null;
  nombre?: string | null;
  servicioId: number | null;
  inicio: number;
  fin: number;
  origen: "bot" | "peluquero" | "sin_reserva";
  estado: "reservada" | "confirmada" | "llego" | "no_vino" | "cancelada";
  precioBs: number;
  creado: number;
}

export function insertarCita(d: DB, tenantId: number, c: NuevaCita): number {
  const info = d
    .prepare(
      `INSERT INTO appointments (tenant_id, client_id, nombre_cliente, service_id, inicio, fin, origen, estado, precio_bs, creado, actualizado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(tenantId, c.clientId ?? null, c.nombre ?? null, c.servicioId, c.inicio, c.fin, c.origen, c.estado, c.precioBs, c.creado, c.creado);
  return Number(info.lastInsertRowid);
}

export function cambiarEstado(d: DB, tenantId: number, id: number, estado: Reserva["estado"], ahora: number) {
  d.prepare("UPDATE appointments SET estado = ?, actualizado = ? WHERE tenant_id = ? AND id = ?").run(estado, ahora, tenantId, id);
}

export function esConflictoDeHorario(e: unknown): boolean {
  const err = e as { code?: string; message?: string } | null;
  return !!err && (err.code === "SQLITE_CONSTRAINT_UNIQUE" || /UNIQUE constraint failed/i.test(err.message ?? ""));
}

// ---------------------------------------------------------------------------
// Clientes
// ---------------------------------------------------------------------------

export function asegurarCliente(d: DB, tenantId: number, telefono: string, nombre: string): { id: number; nombre: string } {
  d.prepare("INSERT OR IGNORE INTO clients (tenant_id, telefono, nombre) VALUES (?, ?, ?)").run(tenantId, telefono, nombre || "Cliente");
  return d.prepare("SELECT id, nombre FROM clients WHERE tenant_id = ? AND telefono = ?").get(tenantId, telefono) as { id: number; nombre: string };
}

/** Datos del cliente para el motor: su "lo de siempre" y su reserva pendiente. */
export function clienteCtx(d: DB, tenantId: number, telefono: string, nombrePerfil: string, ahora: number): ClienteCtx & { id: number } {
  const c = asegurarCliente(d, tenantId, telefono, nombrePerfil);
  const habitual = d
    .prepare(
      `SELECT service_id AS id, COUNT(*) AS n, MAX(inicio) AS ultima FROM appointments
       WHERE tenant_id = ? AND client_id = ? AND estado = 'llego' AND service_id IS NOT NULL
       GROUP BY service_id ORDER BY n DESC, ultima DESC LIMIT 1`,
    )
    .get(tenantId, c.id) as { id: number } | undefined;
  const reserva = d
    .prepare(
      `${SQL_RESERVA} WHERE a.tenant_id = ? AND a.client_id = ? AND a.estado IN ('reservada', 'confirmada') AND a.fin > ?
       ORDER BY a.inicio LIMIT 1`,
    )
    .get(tenantId, c.id, ahora) as Reserva | undefined;
  return { id: c.id, telefono, nombre: c.nombre, servicioHabitualId: habitual?.id ?? null, reserva: reserva ?? null };
}

// ---------------------------------------------------------------------------
// Conversaciones y mensajes
// ---------------------------------------------------------------------------

export function leerConversacion(d: DB, tenantId: number, telefono: string): EstadoConv | null {
  const f = d.prepare("SELECT estado_json FROM conversations WHERE tenant_id = ? AND telefono = ?").get(tenantId, telefono) as
    | { estado_json: string }
    | undefined;
  return f ? (JSON.parse(f.estado_json) as EstadoConv) : null;
}

export function guardarConversacion(d: DB, tenantId: number, telefono: string, estado: EstadoConv, ahora: number) {
  d.prepare(
    `INSERT INTO conversations (tenant_id, telefono, estado_json, actualizado) VALUES (?, ?, ?, ?)
     ON CONFLICT(tenant_id, telefono) DO UPDATE SET estado_json = excluded.estado_json, actualizado = excluded.actualizado`,
  ).run(tenantId, telefono, JSON.stringify(estado), ahora);
}

export type CuerpoMensaje = Saliente | Entrante;

export interface MensajeGuardado {
  id: number;
  direccion: "in" | "out";
  cuerpo: CuerpoMensaje;
  /** Instante del local (reloj de demo si corresponde). */
  creado: number;
}

export function guardarMensaje(d: DB, tenantId: number, telefono: string, direccion: "in" | "out", cuerpo: CuerpoMensaje, creado: number): number {
  const info = d
    .prepare("INSERT INTO messages (tenant_id, telefono, direccion, cuerpo_json, creado) VALUES (?, ?, ?, ?, ?)")
    .run(tenantId, telefono, direccion, JSON.stringify(cuerpo), creado);
  return Number(info.lastInsertRowid);
}

export function mensajesDe(d: DB, tenantId: number, telefono: string, desdeId = 0): MensajeGuardado[] {
  const filas = d
    .prepare("SELECT id, direccion, cuerpo_json, creado FROM messages WHERE tenant_id = ? AND telefono = ? AND id > ? ORDER BY id")
    .all(tenantId, telefono, desdeId) as { id: number; direccion: "in" | "out"; cuerpo_json: string; creado: number }[];
  return filas.map((f) => ({ id: f.id, direccion: f.direccion, cuerpo: JSON.parse(f.cuerpo_json), creado: f.creado }));
}

export function borrarChat(d: DB, tenantId: number, telefono: string) {
  d.prepare("DELETE FROM messages WHERE tenant_id = ? AND telefono = ?").run(tenantId, telefono);
  d.prepare("DELETE FROM conversations WHERE tenant_id = ? AND telefono = ?").run(tenantId, telefono);
}

// ---------------------------------------------------------------------------
// Eventos (para /betas)
// ---------------------------------------------------------------------------

export function registrarEvento(d: DB, tenantId: number, tipo: string, datos: object, creado: number) {
  d.prepare("INSERT INTO events (tenant_id, tipo, datos_json, creado) VALUES (?, ?, ?, ?)").run(tenantId, tipo, JSON.stringify(datos), creado);
}
