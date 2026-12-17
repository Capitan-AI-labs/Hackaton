// Vista de betas (9.7): quién usa Capitán y a quién hay que ir a ver.
// "Usar" = el peluquero hizo algo (abrió la app, tocó un botón, escribió un
// comando). Lo que hace el bot solo no cuenta.

import { claveDia, DIA, diferenciaDias, hora } from "@/engine/tiempo";
import { vertical } from "@/engine/verticales";
import { db } from "./db";
import { ahoraDe } from "./reloj";
import { todosLosLocales } from "./repo";

export type Semaforo = "verde" | "amarillo" | "rojo";

export interface FilaBeta {
  slug: string;
  nombre: string;
  emoji: string;
  color: string;
  dueno: string;
  token: string;
  ejemplo: boolean;
  nuevo: boolean;
  semaforo: Semaforo;
  dias: number;
  ultimaVez: string;
  reservasBot: number;
  llego: number;
  plata: number;
  noEntendidos: number;
}

export interface ResumenBetas {
  filas: FilaBeta[];
  alDia: number;
  flojos: number;
  enRiesgo: number;
  hayEjemplos: boolean;
  actualizado: number;
}

/** Eventos que el sistema genera solo: no son uso del peluquero. */
const AUTOMATICOS = ["reserva_bot", "no_entendido", "pidio_contacto", "recordatorio", "buen_dia", "cierre"];

const ORDEN: Record<Semaforo, number> = { rojo: 0, amarillo: 1, verde: 2 };

export function semaforoDe(dias: number): Semaforo {
  if (dias <= 0) return "verde";
  if (dias <= 3) return "amarillo";
  return "rojo";
}

export function ultimaVezTexto(ms: number, ahora: number, zona: string): string {
  const dias = Math.max(0, diferenciaDias(claveDia(ms, zona), claveDia(ahora, zona)));
  if (dias === 0) return `Hoy ${hora(ms, zona)}`;
  if (dias === 1) return `Ayer ${hora(ms, zona)}`;
  return `Hace ${dias} días`;
}

export function resumenBetas(): ResumenBetas {
  const d = db();
  const marcas = AUTOMATICOS.map(() => "?").join(", ");
  const ultimoUso = d.prepare(`SELECT MAX(creado) AS t FROM events WHERE tenant_id = ? AND tipo NOT IN (${marcas})`);
  const contar = d.prepare(
    `SELECT
       SUM(CASE WHEN origen = 'bot' AND creado > @desde AND creado <= @ahora THEN 1 ELSE 0 END) AS bot,
       SUM(CASE WHEN estado = 'llego' AND origen != 'sin_reserva' AND inicio > @desde AND inicio <= @ahora THEN 1 ELSE 0 END) AS llego,
       SUM(CASE WHEN estado = 'llego' AND inicio > @desde AND inicio <= @ahora THEN precio_bs ELSE 0 END) AS plata
     FROM appointments WHERE tenant_id = @t`,
  );
  const noEntendidos = d.prepare("SELECT COUNT(*) AS n FROM events WHERE tenant_id = ? AND tipo = 'no_entendido' AND creado > ? AND creado <= ?");

  const filas: FilaBeta[] = todosLosLocales(d).map((fila) => {
    const ahora = ahoraDe(d, fila);
    const zona = fila.zona_horaria;
    const t = (ultimoUso.get(fila.id, ...AUTOMATICOS) as { t: number | null }).t ?? fila.creado;
    const usado = Math.min(t, ahora);
    const dias = Math.max(0, diferenciaDias(claveDia(usado, zona), claveDia(ahora, zona)));
    const desde = ahora - 7 * DIA;
    const c = contar.get({ t: fila.id, desde, ahora }) as { bot: number | null; llego: number | null; plata: number | null };
    const ne = (noEntendidos.get(fila.id, desde, ahora) as { n: number }).n;
    const ejemplo = !!fila.es_ejemplo || !!fila.es_demo;
    return {
      slug: fila.slug,
      nombre: fila.nombre,
      emoji: vertical(fila.rubro).emoji,
      color: fila.color,
      dueno: fila.nombre_dueno,
      token: fila.token_privado,
      ejemplo,
      nuevo: !ejemplo && Date.now() - fila.creado < 7 * DIA,
      semaforo: semaforoDe(dias),
      dias,
      ultimaVez: ultimaVezTexto(usado, ahora, zona),
      reservasBot: c.bot ?? 0,
      llego: c.llego ?? 0,
      plata: c.plata ?? 0,
      noEntendidos: ne,
    };
  });
  filas.sort((a, b) => ORDEN[a.semaforo] - ORDEN[b.semaforo] || b.dias - a.dias || a.nombre.localeCompare(b.nombre, "es"));
  return {
    filas,
    alDia: filas.filter((f) => f.semaforo === "verde").length,
    flojos: filas.filter((f) => f.semaforo === "amarillo").length,
    enRiesgo: filas.filter((f) => f.semaforo === "rojo").length,
    hayEjemplos: filas.some((f) => f.ejemplo),
    actualizado: Date.now(),
  };
}
