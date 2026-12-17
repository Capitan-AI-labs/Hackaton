// Cálculo de horarios (sección 6.7). Un solo sillón por local.

import { claveDia, diaSemanaDeClave, DIAS_CLAVE, MINUTO, msDeClaveYHora, sumarDias, type ClaveDia } from "./tiempo";
import type { Intervalo, LocalCtx } from "./tipos";

/** No se ofrecen horarios que empiecen en menos de 15 minutos. */
export const MARGEN_MIN = 15;
/** Hasta cuántos días adelante se buscan horarios libres. */
export const DIAS_ADELANTE = 7;

type LocalHorario = Pick<LocalCtx, "horario" | "zona" | "duracionMin">;

export function tramoDelDia(local: LocalHorario, clave: ClaveDia): [number, number] | null {
  const h = local.horario[DIAS_CLAVE[diaSemanaDeClave(clave)]];
  if (!h) return null;
  return [msDeClaveYHora(clave, h[0], local.zona), msDeClaveYHora(clave, h[1], local.zona)];
}

/** Inicios de cada bloque de la jornada (de duracionMin en duracionMin). */
export function turnosDelDia(local: LocalHorario, clave: ClaveDia): number[] {
  const t = tramoDelDia(local, clave);
  if (!t) return [];
  const paso = local.duracionMin * MINUTO;
  const res: number[] = [];
  for (let s = t[0]; s + paso <= t[1]; s += paso) res.push(s);
  return res;
}

export function seSolapan(a: Intervalo, b: Intervalo): boolean {
  return a.inicio < b.fin && b.inicio < a.fin;
}

export function estaLibre(inicio: number, local: LocalHorario, ocupados: Intervalo[]): boolean {
  const fin = inicio + local.duracionMin * MINUTO;
  return !ocupados.some((o) => seSolapan({ inicio, fin }, o));
}

/** ¿Ese instante es el inicio de un bloque de la jornada? */
export function esTurno(inicio: number, local: LocalHorario): boolean {
  return turnosDelDia(local, claveDia(inicio, local.zona)).includes(inicio);
}

export interface DiaLibres {
  clave: ClaveDia;
  turnos: number[];
}

/** Turnos libres desde ahora (con el margen), agrupados por día. */
export function libresPorDia(
  local: LocalHorario,
  ocupados: Intervalo[],
  ahora: number,
  opciones: { dias?: number; margenMin?: number; excluir?: number[]; desde?: ClaveDia } = {},
): DiaLibres[] {
  const { dias = DIAS_ADELANTE, margenMin = MARGEN_MIN, excluir = [] } = opciones;
  const hoy = claveDia(ahora, local.zona);
  const inicioBusqueda = opciones.desde ?? hoy;
  const res: DiaLibres[] = [];
  for (let i = 0; i <= dias; i++) {
    const clave = sumarDias(hoy, i);
    if (clave < inicioBusqueda) continue;
    const turnos = turnosDelDia(local, clave).filter(
      (s) => s >= ahora + margenMin * MINUTO && !excluir.includes(s) && estaLibre(s, local, ocupados),
    );
    if (turnos.length) res.push({ clave, turnos });
  }
  return res;
}

export function primerosLibres(
  local: LocalHorario,
  ocupados: Intervalo[],
  ahora: number,
  n: number,
  opciones: { excluir?: number[]; desde?: ClaveDia } = {},
): number[] {
  return libresPorDia(local, ocupados, ahora, opciones)
    .flatMap((d) => d.turnos)
    .slice(0, n);
}

/** Libres más cercanos a una hora pedida (para "A las 16:30 ya está ocupado"). */
export function libresCercanos(local: LocalHorario, ocupados: Intervalo[], ahora: number, objetivo: number, n: number): number[] {
  const dia = claveDia(objetivo, local.zona);
  const candidatos = libresPorDia(local, ocupados, ahora)
    .filter((d) => d.clave >= dia)
    .slice(0, 2)
    .flatMap((d) => d.turnos);
  return candidatos
    .map((s) => ({ s, dist: Math.abs(s - objetivo) + (s < objetivo ? 1 : 0) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, n)
    .map((x) => x.s)
    .sort((a, b) => a - b);
}

export type SituacionHoy = "normal" | "lleno" | "cerrado_ya" | "no_atiende";

/** Cómo está el día de hoy para reservar. */
export function situacionHoy(local: LocalHorario, ocupados: Intervalo[], ahora: number): SituacionHoy {
  const hoy = claveDia(ahora, local.zona);
  if (!tramoDelDia(local, hoy)) return "no_atiende";
  const futuros = turnosDelDia(local, hoy).filter((s) => s >= ahora + MARGEN_MIN * MINUTO);
  if (futuros.length === 0) return "cerrado_ya";
  if (futuros.some((s) => estaLibre(s, local, ocupados))) return "normal";
  return "lleno";
}

/** ¿El local está atendiendo en este momento? */
export function estaAbierto(local: LocalHorario, ahora: number): boolean {
  const t = tramoDelDia(local, claveDia(ahora, local.zona));
  return !!t && ahora >= t[0] && ahora < t[1];
}

export function cierreDeHoy(local: LocalHorario, ahora: number): number | null {
  const t = tramoDelDia(local, claveDia(ahora, local.zona));
  return t ? t[1] : null;
}
