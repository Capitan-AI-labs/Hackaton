// Cuentas de la plata: el día, la semana y el mes. Puro.
// Plata del día = suma de precio_bs de reservas en estado "llego" con inicio hoy.

import { bs, capitalizar, miles } from "./formato";
import {
  claveDia,
  DIAS_INICIAL,
  DIAS_NOMBRE,
  diaSemanaDeClave,
  diferenciaDias,
  lunesDeSemana,
  partesClave,
  partesLocales,
  sumarDias,
  type ClaveDia,
} from "./tiempo";
import type { Reserva } from "./tipos";

export interface Cifras {
  monto: number;
  cortes: number;
  noVino: number;
  sinReserva: number;
}

const VACIAS: Cifras = { monto: 0, cortes: 0, noVino: 0, sinReserva: 0 };

function sumar(reservas: Reserva[]): Cifras {
  const c = { ...VACIAS };
  for (const r of reservas) {
    if (r.estado === "llego") {
      c.monto += r.precioBs;
      c.cortes += 1;
      if (r.origen === "sin_reserva") c.sinReserva += 1;
    } else if (r.estado === "no_vino") {
      c.noVino += 1;
    }
  }
  return c;
}

/** Reservas entre dos claves de día (incluidas) y, opcionalmente, antes de un instante. */
function entre(reservas: Reserva[], zona: string, desde: ClaveDia, hasta: ClaveDia, antesDe?: number): Reserva[] {
  return reservas.filter((r) => {
    const c = claveDia(r.inicio, zona);
    return c >= desde && c <= hasta && (antesDe == null || r.inicio < antesDe);
  });
}

export function cifrasDelDia(reservas: Reserva[], clave: ClaveDia, zona: string): Cifras {
  return sumar(entre(reservas, zona, clave, clave));
}

export interface Comparacion {
  diferencia: number;
  tono: "sube" | "baja" | "igual";
  texto: string;
}

function comparar(actual: number, anterior: number, contra: string): Comparacion {
  const d = actual - anterior;
  if (d === 0) return { diferencia: 0, tono: "igual", texto: `Igual que ${contra}` };
  if (d > 0) return { diferencia: d, tono: "sube", texto: `↑ ${bs(d)} más que ${contra}` };
  return { diferencia: d, tono: "baja", texto: `↓ ${bs(-d)} menos que ${contra}` };
}

export interface Barra {
  clave: string;
  etiqueta: string;
  monto: number;
  cortes: number;
  estado: "pasado" | "actual" | "futuro";
  detalle: string;
}

export interface Vista {
  titulo: string;
  monto: number;
  comparacion: Comparacion | null;
  barras: Barra[];
  cifras: Cifras;
  /** Atendidos de hoy (solo en la vista "Hoy"). */
  atendidos?: { id: number; inicio: number; servicio: string; precioBs: number; nombre: string | null; origen: string }[];
}

export interface Plata {
  hoy: Vista;
  semana: Vista;
  mes: Vista;
  frase: string | null;
}

/** Cuántos días de datos hay (desde la primera atención registrada). */
function diasDeDatos(reservas: Reserva[], ahora: number, zona: string): number {
  let primera = Infinity;
  for (const r of reservas) if (r.estado === "llego" && r.inicio < primera) primera = r.inicio;
  if (!isFinite(primera)) return 0;
  return diferenciaDias(claveDia(primera, zona), claveDia(ahora, zona));
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function calcularPlata(
  reservas: Reserva[],
  ahora: number,
  zona: string,
  unidades: string,
  unidad: string,
  nombreServicio: (id: number | null) => string,
): Plata {
  const hoy = claveDia(ahora, zona);
  const semanaPasada = ahora - 7 * 86_400_000;
  const dsHoy = diaSemanaDeClave(hoy);
  const nombreHoy = DIAS_NOMBRE[dsHoy];
  const plural = (n: number) => `${miles(n)} ${n === 1 ? unidad : unidades}`;

  // ---- Hoy
  const deHoy = entre(reservas, zona, hoy, hoy);
  const cifrasHoy = sumar(deHoy);
  const mismoDiaPasado = sumar(entre(reservas, zona, sumarDias(hoy, -7), sumarDias(hoy, -7), semanaPasada));
  const vistaHoy: Vista = {
    titulo: "HOY",
    monto: cifrasHoy.monto,
    comparacion: mismoDiaPasado.cortes > 0 ? comparar(cifrasHoy.monto, mismoDiaPasado.monto, `el ${nombreHoy} pasado`) : null,
    barras: [],
    cifras: cifrasHoy,
    atendidos: deHoy
      .filter((r) => r.estado === "llego")
      .sort((a, b) => b.inicio - a.inicio)
      .map((r) => ({ id: r.id, inicio: r.inicio, servicio: nombreServicio(r.servicioId), precioBs: r.precioBs, nombre: r.nombre, origen: r.origen })),
  };

  // ---- Semana (lunes a domingo)
  const lunes = lunesDeSemana(hoy);
  const barrasSemana: Barra[] = [];
  for (let i = 0; i < 7; i++) {
    const clave = sumarDias(lunes, i);
    const c = cifrasDelDia(reservas, clave, zona);
    const ds = diaSemanaDeClave(clave);
    barrasSemana.push({
      clave,
      etiqueta: DIAS_INICIAL[ds],
      monto: c.monto,
      cortes: c.cortes,
      estado: clave < hoy ? "pasado" : clave === hoy ? "actual" : "futuro",
      detalle: `${capitalizar(DIAS_NOMBRE[ds])} · ${bs(c.monto)} · ${plural(c.cortes)}`,
    });
  }
  // Lo de esta semana cuenta todo lo marcado (también quien llegó antes de su hora);
  // la semana pasada se corta en el mismo instante para comparar parejo.
  const cifrasSemana = sumar(entre(reservas, zona, lunes, hoy));
  const anteriorSemana = sumar(entre(reservas, zona, sumarDias(lunes, -7), sumarDias(hoy, -7), semanaPasada));
  const hayAnterior = entre(reservas, zona, sumarDias(lunes, -7), sumarDias(lunes, -1)).some((r) => r.estado === "llego");
  const vistaSemana: Vista = {
    titulo: "ESTA SEMANA",
    monto: cifrasSemana.monto,
    comparacion: hayAnterior ? comparar(cifrasSemana.monto, anteriorSemana.monto, "la semana pasada") : null,
    barras: barrasSemana,
    cifras: cifrasSemana,
  };

  // ---- Mes: una barra por semana (de lunes a domingo) dentro del mes
  const { anio, mes } = partesClave(hoy);
  const primero = `${anio}-${String(mes).padStart(2, "0")}-01`;
  const finMes = sumarDias(`${mes === 12 ? anio + 1 : anio}-${String(mes === 12 ? 1 : mes + 1).padStart(2, "0")}-01`, -1);
  const barrasMes: Barra[] = [];
  let inicioSemana = primero;
  let numero = 1;
  while (inicioSemana <= finMes) {
    const finSemana = (() => {
      const domingo = sumarDias(lunesDeSemana(inicioSemana), 6);
      return domingo > finMes ? finMes : domingo;
    })();
    const c = sumar(entre(reservas, zona, inicioSemana, finSemana));
    const d1 = partesClave(inicioSemana).dia;
    const d2 = partesClave(finSemana).dia;
    barrasMes.push({
      clave: inicioSemana,
      etiqueta: d1 === d2 ? `${d1}` : `${d1}-${d2}`,
      monto: c.monto,
      cortes: c.cortes,
      estado: finSemana < hoy ? "pasado" : inicioSemana <= hoy ? "actual" : "futuro",
      detalle: `Del ${d1} al ${d2} · ${bs(c.monto)} · ${plural(c.cortes)}`,
    });
    inicioSemana = sumarDias(finSemana, 1);
    numero++;
  }
  void numero;
  const cifrasMes = sumar(entre(reservas, zona, primero, hoy));
  // Mes pasado, hasta el mismo día del mes.
  const { anio: a2, mes: m2 } = mes === 1 ? { anio: anio - 1, mes: 12 } : { anio, mes: mes - 1 };
  const primeroAnterior = `${a2}-${String(m2).padStart(2, "0")}-01`;
  const finAnterior = sumarDias(primero, -1);
  const diaHoy = partesClave(hoy).dia;
  const mismoDiaAnterior = (() => {
    const tope = `${a2}-${String(m2).padStart(2, "0")}-${String(diaHoy).padStart(2, "0")}`;
    return tope > finAnterior ? finAnterior : tope;
  })();
  const hayMesAnterior = entre(reservas, zona, primeroAnterior, primeroAnterior < finAnterior ? sumarDias(primeroAnterior, 6) : finAnterior).some(
    (r) => r.estado === "llego",
  );
  const p = partesLocales(ahora, zona);
  const horaHoy = p.hora * 60 + p.minuto;
  const anteriorMes = sumar(
    entre(reservas, zona, primeroAnterior, mismoDiaAnterior).filter((r) => {
      if (claveDia(r.inicio, zona) < mismoDiaAnterior) return true;
      const q = partesLocales(r.inicio, zona);
      return q.hora * 60 + q.minuto < horaHoy;
    }),
  );
  const vistaMes: Vista = {
    titulo: MESES[mes - 1].toUpperCase(),
    monto: cifrasMes.monto,
    comparacion: hayMesAnterior ? comparar(cifrasMes.monto, anteriorMes.monto, "el mes pasado") : null,
    barras: barrasMes,
    cifras: cifrasMes,
  };

  return { hoy: vistaHoy, semana: vistaSemana, mes: vistaMes, frase: frase(reservas, ahora, zona, barrasSemana, cifrasSemana) };
}

/**
 * Una sola frase, en este orden, y solo con 2 semanas o más de datos:
 * 1. Hoy es su mejor día de la semana.
 * 2. Un día hábil rinde menos de la mitad del promedio.
 * 3. 3 o más "no vino" en la semana.
 */
export function frase(reservas: Reserva[], ahora: number, zona: string, barrasSemana: Barra[], cifrasSemana: Cifras): string | null {
  if (diasDeDatos(reservas, ahora, zona) < 14) return "Todavía estamos juntando tus números. Vuelve en unos días.";
  const hoy = claveDia(ahora, zona);

  // 1. Mejor día de la semana (con al menos dos días anteriores para comparar).
  const actual = barrasSemana.find((b) => b.estado === "actual");
  const pasados = barrasSemana.filter((b) => b.estado === "pasado" && b.monto > 0);
  if (actual && actual.monto > 0 && pasados.length >= 2 && pasados.every((b) => actual.monto > b.monto)) {
    return "Hoy es tu mejor día de la semana.";
  }

  // 2. Día flojo: promedio por día de la semana en las últimas 4 semanas completas.
  const lunes = lunesDeSemana(hoy);
  const desde = sumarDias(lunes, -28);
  const porDia = new Map<number, Map<string, number>>();
  for (const r of reservas) {
    if (r.estado !== "llego") continue;
    const c = claveDia(r.inicio, zona);
    if (c < desde || c >= lunes) continue;
    const ds = diaSemanaDeClave(c);
    if (!porDia.has(ds)) porDia.set(ds, new Map());
    const m = porDia.get(ds)!;
    m.set(c, (m.get(c) ?? 0) + r.precioBs);
  }
  const promedios: [number, number][] = [];
  for (const [ds, m] of porDia) {
    const valores = [...m.values()];
    promedios.push([ds, valores.reduce((a, b) => a + b, 0) / valores.length]);
  }
  if (promedios.length >= 3) {
    const general = promedios.reduce((a, [, v]) => a + v, 0) / promedios.length;
    const [peorDia, peor] = promedios.sort((a, b) => a[1] - b[1])[0];
    if (peor < general / 2) return `Tu ${DIAS_NOMBRE[peorDia]} está flojo.`;
  }

  // 3. No vinieron.
  if (cifrasSemana.noVino >= 3) return `Esta semana ${cifrasSemana.noVino} no vinieron. Los recordatorios ayudan.`;
  return null;
}
