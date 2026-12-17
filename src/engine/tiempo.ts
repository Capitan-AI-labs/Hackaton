// Utilidades de hora. Todo se guarda en milisegundos UTC y se muestra en la
// zona del local (por defecto America/La_Paz). Funciones puras: nadie llama a
// Date.now() aquí; "ahora" siempre entra por parámetro.

export const ZONA_POR_DEFECTO = "America/La_Paz";
export const MINUTO = 60_000;
export const HORA = 60 * MINUTO;
export const DIA = 24 * HORA;

export type ClaveDia = string; // "2026-12-18"

export const DIAS_CLAVE = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"] as const;
export type DiaClave = (typeof DIAS_CLAVE)[number];

export const DIAS_NOMBRE = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const DIAS_INICIAL = ["D", "L", "M", "X", "J", "V", "S"];

export interface PartesLocales {
  anio: number;
  mes: number; // 1-12
  dia: number;
  hora: number;
  minuto: number;
  diaSemana: number; // 0 = domingo
}

const formateadores = new Map<string, Intl.DateTimeFormat>();
function formateador(zona: string) {
  let f = formateadores.get(zona);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: zona,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      weekday: "short",
    });
    formateadores.set(zona, f);
  }
  return f;
}

const SEMANA_EN: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function partesLocales(ms: number, zona = ZONA_POR_DEFECTO): PartesLocales {
  const partes = formateador(zona).formatToParts(new Date(ms));
  const p: Record<string, string> = {};
  for (const x of partes) p[x.type] = x.value;
  return {
    anio: Number(p.year),
    mes: Number(p.month),
    dia: Number(p.day),
    hora: Number(p.hour) % 24,
    minuto: Number(p.minute),
    diaSemana: SEMANA_EN[p.weekday] ?? 0,
  };
}

/** Diferencia (ms) entre la hora local y UTC en ese instante. La Paz: -4 h. */
function desfase(ms: number, zona: string): number {
  const p = partesLocales(ms, zona);
  const comoUtc = Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto);
  const sinSegundos = ms - (((ms % MINUTO) + MINUTO) % MINUTO);
  return comoUtc - sinSegundos;
}

/** Instante UTC de una fecha y hora locales. */
export function msDesdeLocal(anio: number, mes: number, dia: number, hora: number, minuto: number, zona = ZONA_POR_DEFECTO): number {
  const supuesto = Date.UTC(anio, mes - 1, dia, hora, minuto);
  let ms = supuesto - desfase(supuesto, zona);
  // Segunda pasada por si el desfase cambia justo en ese tramo (horario de verano).
  const corregido = supuesto - desfase(ms, zona);
  if (corregido !== ms) ms = corregido;
  return ms;
}

export function claveDia(ms: number, zona = ZONA_POR_DEFECTO): ClaveDia {
  const p = partesLocales(ms, zona);
  return `${p.anio}-${String(p.mes).padStart(2, "0")}-${String(p.dia).padStart(2, "0")}`;
}

export function partesClave(clave: ClaveDia): { anio: number; mes: number; dia: number } {
  const [a, m, d] = clave.split("-").map(Number);
  return { anio: a, mes: m, dia: d };
}

export function sumarDias(clave: ClaveDia, n: number): ClaveDia {
  const { anio, mes, dia } = partesClave(clave);
  const f = new Date(Date.UTC(anio, mes - 1, dia + n));
  return `${f.getUTCFullYear()}-${String(f.getUTCMonth() + 1).padStart(2, "0")}-${String(f.getUTCDate()).padStart(2, "0")}`;
}

export function diaSemanaDeClave(clave: ClaveDia): number {
  const { anio, mes, dia } = partesClave(clave);
  return new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
}

export function diferenciaDias(desde: ClaveDia, hasta: ClaveDia): number {
  const a = partesClave(desde);
  const b = partesClave(hasta);
  return Math.round((Date.UTC(b.anio, b.mes - 1, b.dia) - Date.UTC(a.anio, a.mes - 1, a.dia)) / DIA);
}

/** "HH:MM" del día local → ms. */
export function msDeClaveYHora(clave: ClaveDia, hhmm: string, zona = ZONA_POR_DEFECTO): number {
  const { anio, mes, dia } = partesClave(clave);
  const [h, m] = hhmm.split(":").map(Number);
  return msDesdeLocal(anio, mes, dia, h, m, zona);
}

export function inicioDelDia(ms: number, zona = ZONA_POR_DEFECTO): number {
  return msDeClaveYHora(claveDia(ms, zona), "00:00", zona);
}

/** Lunes de la semana de esa clave (semana de lunes a domingo). */
export function lunesDeSemana(clave: ClaveDia): ClaveDia {
  const ds = diaSemanaDeClave(clave);
  const atras = (ds + 6) % 7;
  return sumarDias(clave, -atras);
}

/** "16:00", "9:30" (sin cero a la izquierda en la hora). */
export function hora(ms: number, zona = ZONA_POR_DEFECTO): string {
  const p = partesLocales(ms, zona);
  return `${p.hora}:${String(p.minuto).padStart(2, "0")}`;
}

/** "09:00" → minutos desde medianoche. */
export function minutosDe(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function hhmmDeMinutos(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

/** Etiqueta corta del día de un instante respecto de "ahora": Hoy, Mañana, Lunes… */
export function etiquetaDia(ms: number, ahora: number, zona = ZONA_POR_DEFECTO): string {
  const d = diferenciaDias(claveDia(ahora, zona), claveDia(ms, zona));
  if (d === 0) return "Hoy";
  if (d === 1) return "Mañana";
  const nombre = DIAS_NOMBRE[partesLocales(ms, zona).diaSemana];
  return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

/** "hoy 16:00", "mañana 9:00", "el lunes 9:00" (para medio de frase). */
export function cuandoEnFrase(ms: number, ahora: number, zona = ZONA_POR_DEFECTO): string {
  const e = etiquetaDia(ms, ahora, zona);
  const h = hora(ms, zona);
  if (e === "Hoy" || e === "Mañana") return `${e.toLowerCase()} ${h}`;
  return `el ${e.toLowerCase()} ${h}`;
}

/** "de hoy 16:00", "de mañana 9:00", "del lunes 9:00". */
export function deCuando(ms: number, ahora: number, zona = ZONA_POR_DEFECTO): string {
  const c = cuandoEnFrase(ms, ahora, zona);
  return c.startsWith("el ") ? `del ${c.slice(3)}` : `de ${c}`;
}

/** "Hoy 16:00", "Mañana 9:00", "Lunes 9:00". */
export function etiquetaHorario(ms: number, ahora: number, zona = ZONA_POR_DEFECTO): string {
  return `${etiquetaDia(ms, ahora, zona)} ${hora(ms, zona)}`;
}
