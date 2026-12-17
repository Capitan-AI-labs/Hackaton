// Interpretación de texto libre con reglas simples (sin IA).

import { normalizar } from "./formato";
import { tramoDelDia } from "./horarios";
import { claveDia, msDeClaveYHora, sumarDias, hhmmDeMinutos } from "./tiempo";
import type { LocalCtx, Servicio } from "./tipos";

const SALUDOS = /^(hola+|ola+|holi+|buenas|buen dia|buenos dias|buenas tardes|buenas noches|hi|hello|que tal|alo|hey)\b/;
const QUIERE_RESERVAR = /\b(reserv\w*|turno|cita|campo|espacio|atiend\w*|corte|cortarme)\b/;

export function esSaludo(n: string): boolean {
  return SALUDOS.test(n) || QUIERE_RESERVAR.test(n);
}

export function esSi(n: string): boolean {
  return /^(si+|sip|simon|dale|ok|okay|okey|oki|ya|listo|bueno|va|de una|claro|perfecto|esta bien|genial|correcto|confirmo)\b/.test(n);
}

export function esNo(n: string): boolean {
  return /^(no+|nop|nel|nada)\b/.test(n);
}

export function esCancelar(n: string): boolean {
  return /\bcancel\w*\b|\banul\w*\b/.test(n);
}

export function pideOtra(n: string): boolean {
  return /\b(otra|otras|otro horario|otros horarios|mas tarde|despues|mas temprano|otra hora)\b/.test(n);
}

export function pideContacto(n: string, local: Pick<LocalCtx, "nombreDueno">): boolean {
  const dueno = normalizar(local.nombreDueno).split(" ")[0];
  if (/\b(hablar|llamar|contacto|numero del|con el dueno|con la duena|persona)\b/.test(n)) return true;
  if (!dueno) return false;
  return n === dueno || n === `con ${dueno}` || n === `don ${dueno}` || n === `dona ${dueno}` || n === `${dueno} por favor`;
}

const STOP = new Set(["y", "de", "con", "la", "el", "los", "las", "un", "una", "para", "mas", "+"]);

function tokens(t: string): string[] {
  return normalizar(t.replace(/\+/g, " y ")).split(" ").filter((x) => x && !STOP.has(x));
}

/** Busca el servicio mencionado. Si menciona "corte y barba", gana el más completo. */
export function buscarServicio(texto: string, servicios: Servicio[]): Servicio | null {
  const entrada = new Set(tokens(texto));
  let mejor: Servicio | null = null;
  let puntos = 0;
  for (const s of servicios) {
    const ts = [...new Set([...tokens(s.nombre), ...tokens(s.nombreCorto)])];
    const necesarios = tokens(s.nombre);
    if (necesarios.length === 0) continue;
    const todos = necesarios.every((t) => entrada.has(t) || entrada.has(t.replace(/s$/, "")) || entrada.has(`${t}s`));
    if (!todos) continue;
    const p = ts.filter((t) => entrada.has(t)).length + necesarios.length * 10;
    if (p > puntos) {
      puntos = p;
      mejor = s;
    }
  }
  if (mejor) return mejor;
  // "1", "2", "3": por número de opción.
  const n = normalizar(texto);
  if (/^\d$/.test(n)) {
    const i = Number(n) - 1;
    return servicios[i] ?? null;
  }
  return null;
}

export interface HoraPedida {
  /** Instante pedido (en el día pedido). */
  ms: number;
  /** ¿Coincide con el inicio de un bloque de la jornada? */
  exacta: boolean;
}

/**
 * "a las 5", "16:30", "4 de la tarde", "mañana 9" → instante. Si la hora es
 * ambigua (5 → 5:00 o 17:00) elige la que cae dentro del horario del local.
 */
export function interpretarHora(texto: string, local: LocalCtx, ahora: number): HoraPedida | null {
  let n = normalizar(texto);
  const manana = /\bmanana\b/.test(n.replace(/de la manana/g, ""));
  const marcaAm = /\b(am|de la manana|a\.?m)\b/.test(n);
  const marcaPm = /\b(pm|de la tarde|de la noche|p\.?m)\b/.test(n);
  n = n.replace(/de la (manana|tarde|noche)/g, " ");
  const m = n.match(/(?:^|\s)(\d{1,2})(?:\s?(?::|h|\.)\s?(\d{2}))?(?:\s?(?:hrs|hr|h))?(?=\s|$)/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (h > 23 || min > 59) return null;
  let candidatos: number[];
  if (marcaPm) candidatos = [h < 12 ? h + 12 : h];
  else if (marcaAm) candidatos = [h === 12 ? 0 : h];
  else if (h >= 1 && h <= 11) candidatos = [h, h + 12];
  else candidatos = [h];
  const hoy = claveDia(ahora, local.zona);
  const dias = manana ? [sumarDias(hoy, 1)] : [hoy, sumarDias(hoy, 1)];
  for (const dia of dias) {
    const tramo = tramoDelDia(local, dia);
    if (!tramo) continue;
    for (const c of candidatos) {
      const ms = msDeClaveYHora(dia, hhmmDeMinutos(c * 60 + min), local.zona);
      if (ms < tramo[0] || ms >= tramo[1]) continue;
      if (ms <= ahora) continue;
      const exacta = (ms - tramo[0]) % (local.duracionMin * 60_000) === 0;
      return { ms, exacta };
    }
  }
  return null;
}
