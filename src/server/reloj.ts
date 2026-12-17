// Reloj de demo (sección 6.6): si el local es de demo, "ahora" es hoy a las
// 15:20 en La Paz y avanza en tiempo real desde el último "Reiniciar demo".
// Para locales reales, "ahora" es el reloj real.

import { claveDia, diaSemanaDeClave, DIAS_CLAVE, msDeClaveYHora, sumarDias, ZONA_POR_DEFECTO } from "@/engine/tiempo";
import type { Horario } from "@/engine/tipos";
import { escribirMeta, leerMeta, type DB } from "./db";

export const HORA_DEMO = "15:20";

export interface RelojDemo {
  base: number; // instante virtual al reiniciar
  epoca: number; // instante real al reiniciar
}

/**
 * Día que usa el demo: el día real en La Paz; si ese día el local no atiende
 * (domingo), el último día que sí atiende. Así el guion funciona cualquier día.
 */
export function diaDemo(realAhora: number, horario: Horario, zona = ZONA_POR_DEFECTO): string {
  let clave = claveDia(realAhora, zona);
  for (let i = 0; i < 7; i++) {
    if (horario[DIAS_CLAVE[diaSemanaDeClave(clave)]]) return clave;
    clave = sumarDias(clave, -1);
  }
  return claveDia(realAhora, zona);
}

export function reiniciarReloj(d: DB, realAhora: number, horario: Horario, zona = ZONA_POR_DEFECTO): RelojDemo {
  const base = msDeClaveYHora(diaDemo(realAhora, horario, zona), HORA_DEMO, zona);
  const reloj = { base, epoca: realAhora };
  escribirMeta(d, "reloj_demo", JSON.stringify(reloj));
  return reloj;
}

export function leerReloj(d: DB): RelojDemo | null {
  const v = leerMeta(d, "reloj_demo");
  return v ? (JSON.parse(v) as RelojDemo) : null;
}

/**
 * "Ahora" de un local. Única puerta al reloj para todo el servidor.
 * El local del demo y los de ejemplo (betas) viven en el reloj del demo, así
 * todo lo que se muestra cuenta la misma tarde a cualquier hora que se abra.
 */
export function ahoraDe(d: DB, local: { es_demo: number; es_ejemplo?: number }, realAhora = Date.now()): number {
  if (!local.es_demo && !local.es_ejemplo) return realAhora;
  const r = leerReloj(d);
  if (!r) return realAhora;
  return r.base + (realAhora - r.epoca);
}
