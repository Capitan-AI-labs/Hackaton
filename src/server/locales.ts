// Alta de locales: los 5 datos → un local con su bot, su app y su QR.

import { acentoLegible, slugDe, sugerirNombreCorto } from "@/engine/formato";
import type { Horario, Rubro } from "@/engine/tipos";
import { vertical } from "@/engine/verticales";
import type { DB } from "./db";

export interface DatosLocal {
  slug?: string;
  nombre: string;
  rubro: Rubro;
  telefonoDueno: string;
  nombreDueno: string;
  horario: Horario;
  duracionMin?: number;
  servicios: { nombre: string; nombreCorto?: string; precioBs: number }[];
  color?: string;
  token?: string;
  esDemo?: boolean;
  esEjemplo?: boolean;
}

export interface FilaLocal {
  id: number;
  slug: string;
  nombre: string;
  rubro: Rubro;
  color: string;
  telefono_dueno: string;
  nombre_dueno: string;
  zona_horaria: string;
  horario_json: string;
  duracion_min: number;
  token_privado: string;
  es_demo: number;
  es_ejemplo: number;
  creado: number;
}

export const HORARIO_TIPICO: Horario = {
  lun: ["09:00", "20:00"],
  mar: ["09:00", "20:00"],
  mie: ["09:00", "20:00"],
  jue: ["09:00", "20:00"],
  vie: ["09:00", "20:00"],
  sab: ["09:00", "20:00"],
  dom: null,
};

export function tokenAleatorio(largo = 10): string {
  const letras = "abcdefghijkmnpqrstuvwxyz23456789";
  let t = "";
  const bytes = new Uint8Array(largo);
  globalThis.crypto.getRandomValues(bytes);
  for (const b of bytes) t += letras[b % letras.length];
  return t;
}

export function slugLibre(d: DB, base: string): string {
  const existe = d.prepare("SELECT 1 FROM tenants WHERE slug = ?");
  if (!existe.get(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const s = `${base}-${i}`;
    if (!existe.get(s)) return s;
  }
  return `${base}-${tokenAleatorio(4)}`;
}

export function insertarLocal(d: DB, datos: DatosLocal, ahora: number): FilaLocal {
  const v = vertical(datos.rubro);
  const color = acentoLegible(datos.color ?? v.color);
  const slug = datos.slug ?? slugLibre(d, slugDe(datos.nombre));
  const duracion = datos.duracionMin ?? v.duracionMin;
  const info = d
    .prepare(
      `INSERT INTO tenants (slug, nombre, rubro, color, telefono_dueno, nombre_dueno, zona_horaria, horario_json,
        duracion_min, token_privado, es_demo, es_ejemplo, creado)
       VALUES (?, ?, ?, ?, ?, ?, 'America/La_Paz', ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      slug,
      datos.nombre.trim(),
      datos.rubro,
      color,
      datos.telefonoDueno.trim(),
      datos.nombreDueno.trim(),
      JSON.stringify(datos.horario),
      duracion,
      datos.token ?? tokenAleatorio(),
      datos.esDemo ? 1 : 0,
      datos.esEjemplo ? 1 : 0,
      ahora,
    );
  const id = Number(info.lastInsertRowid);
  const ins = d.prepare(
    "INSERT INTO services (tenant_id, nombre, nombre_corto, precio_bs, duracion_min, orden) VALUES (?, ?, ?, ?, ?, ?)",
  );
  datos.servicios.forEach((s, i) => {
    const corto = (s.nombreCorto ?? "").trim() || sugerirNombreCorto(s.nombre, s.precioBs);
    ins.run(id, s.nombre.trim(), corto, Math.round(s.precioBs), duracion, i);
  });
  return d.prepare("SELECT * FROM tenants WHERE id = ?").get(id) as FilaLocal;
}
