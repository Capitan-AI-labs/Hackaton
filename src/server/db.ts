// Base SQLite (better-sqlite3). Un solo archivo: data/capitan.db.
// Horas guardadas como milisegundos UTC; se muestran en America/La_Paz.

import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export type DB = Database.Database;

export const RUTA_DB = process.env.CAPITAN_DB ?? path.join(process.cwd(), "data", "capitan.db");

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS tenants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  rubro TEXT NOT NULL,
  color TEXT NOT NULL,
  telefono_dueno TEXT NOT NULL,
  nombre_dueno TEXT NOT NULL DEFAULT '',
  zona_horaria TEXT NOT NULL DEFAULT 'America/La_Paz',
  horario_json TEXT NOT NULL,
  duracion_min INTEGER NOT NULL DEFAULT 30,
  token_privado TEXT NOT NULL,
  es_demo INTEGER NOT NULL DEFAULT 0,
  es_ejemplo INTEGER NOT NULL DEFAULT 0,
  creado INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  nombre_corto TEXT NOT NULL,
  precio_bs INTEGER NOT NULL,
  duracion_min INTEGER NOT NULL,
  orden INTEGER NOT NULL DEFAULT 0,
  activo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  telefono TEXT NOT NULL,
  nombre TEXT NOT NULL,
  ultima_visita INTEGER,
  acepta_mensajes INTEGER NOT NULL DEFAULT 1,
  UNIQUE (tenant_id, telefono)
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
  nombre_cliente TEXT,
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  inicio INTEGER NOT NULL,
  fin INTEGER NOT NULL,
  origen TEXT NOT NULL CHECK (origen IN ('bot', 'peluquero', 'sin_reserva')),
  estado TEXT NOT NULL CHECK (estado IN ('reservada', 'confirmada', 'llego', 'no_vino', 'cancelada')),
  precio_bs INTEGER NOT NULL,
  recordatorio INTEGER NOT NULL DEFAULT 0,
  creado INTEGER NOT NULL,
  actualizado INTEGER NOT NULL
);

-- Dos reservas activas del mismo local no pueden empezar a la misma hora.
CREATE UNIQUE INDEX IF NOT EXISTS ux_reserva_activa ON appointments (tenant_id, inicio)
  WHERE estado IN ('reservada', 'confirmada', 'llego') AND origen <> 'sin_reserva';
CREATE INDEX IF NOT EXISTS ix_appointments_tenant_inicio ON appointments (tenant_id, inicio);

CREATE TABLE IF NOT EXISTS blocks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  inicio INTEGER NOT NULL,
  fin INTEGER NOT NULL,
  motivo TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS conversations (
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  telefono TEXT NOT NULL,
  estado_json TEXT NOT NULL,
  actualizado INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, telefono)
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  telefono TEXT NOT NULL,
  direccion TEXT NOT NULL CHECK (direccion IN ('in', 'out')),
  cuerpo_json TEXT NOT NULL,
  creado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_messages_chat ON messages (tenant_id, telefono, id);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  datos_json TEXT NOT NULL DEFAULT '{}',
  creado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_events_tenant ON events (tenant_id, tipo, creado);

-- Acciones del peluquero ya aplicadas (para reintentos sin duplicar, p. ej. sin señal).
CREATE TABLE IF NOT EXISTS acciones_hechas (
  cid TEXT PRIMARY KEY,
  resultado TEXT NOT NULL DEFAULT '{}',
  creado INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS meta (
  clave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);
`;

declare global {
  var __capitanDb: DB | undefined;
  var __capitanSembrando: boolean | undefined;
}

export function abrirDb(ruta = RUTA_DB): DB {
  if (ruta !== ":memory:") fs.mkdirSync(path.dirname(ruta), { recursive: true });
  const d = new Database(ruta);
  d.pragma("journal_mode = WAL");
  d.pragma("foreign_keys = ON");
  d.pragma("busy_timeout = 3000");
  d.exec(ESQUEMA);
  return d;
}

/** Conexión única por proceso (sobrevive a recargas en desarrollo). */
export function db(): DB {
  if (!globalThis.__capitanDb) {
    const d = abrirDb();
    globalThis.__capitanDb = d;
    const hay = d.prepare("SELECT COUNT(*) AS n FROM tenants").get() as { n: number };
    if (hay.n === 0 && !globalThis.__capitanSembrando) {
      globalThis.__capitanSembrando = true;
      // Import diferido para evitar ciclos.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { sembrarTodo } = require("./semilla") as typeof import("./semilla");
      sembrarTodo(d, Date.now());
      globalThis.__capitanSembrando = false;
    }
  }
  return globalThis.__capitanDb;
}

export function leerMeta(d: DB, clave: string): string | null {
  const fila = d.prepare("SELECT valor FROM meta WHERE clave = ?").get(clave) as { valor: string } | undefined;
  return fila?.valor ?? null;
}

export function escribirMeta(d: DB, clave: string, valor: string) {
  d.prepare("INSERT INTO meta (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor").run(clave, valor);
}
