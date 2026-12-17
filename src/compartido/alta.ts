// Alta de un local (9.5): el formulario, su validación y cómo se convierte en
// un local. Lo usan la pantalla /alta (para la vista previa y los errores en
// vivo) y la API (que vuelve a validar). Puro: sin Next ni base de datos.

import { acentoLegible, botonServicioCabe, miles, sugerirNombreCorto, tituloBotonServicio } from "@/engine/formato";
import { largo } from "@/engine/limites";
import { minutosDe } from "@/engine/tiempo";
import type { DiaClave } from "@/engine/tiempo";
import type { Horario, LocalCtx, Rubro, Servicio } from "@/engine/tipos";
import { RUBROS, VERTICALES } from "@/engine/verticales";

export interface ServicioForm {
  nombre: string;
  /** Texto del campo; se valida como número entero de bolivianos. */
  precio: string;
}

export interface FormAlta {
  rubro: Rubro;
  nombre: string;
  /** Solo los 8 dígitos; el +591 va fijo. */
  telefono: string;
  nombreDueno: string;
  desde: string;
  hasta: string;
  dias: DiaClave[];
  duracionMin: number;
  servicios: ServicioForm[];
  color: string;
}

export type Campo = "nombre" | "telefono" | "nombreDueno" | "horario" | "servicios";

export interface ErroresAlta {
  campos: Partial<Record<Campo, string>>;
  /** Error por fila de servicio (mismo índice que form.servicios). */
  filas: (string | null)[];
}

/** Orden de las píldoras L M X J V S D. */
export const DIAS_SEMANA: { clave: DiaClave; inicial: string; nombre: string }[] = [
  { clave: "lun", inicial: "L", nombre: "lunes" },
  { clave: "mar", inicial: "M", nombre: "martes" },
  { clave: "mie", inicial: "X", nombre: "miércoles" },
  { clave: "jue", inicial: "J", nombre: "jueves" },
  { clave: "vie", inicial: "V", nombre: "viernes" },
  { clave: "sab", inicial: "S", nombre: "sábado" },
  { clave: "dom", inicial: "D", nombre: "domingo" },
];

/** Seis colores; el de cada rubro está entre ellos. Se guardan ya legibles con texto blanco. */
export const COLORES: { nombre: string; valor: string }[] = [
  { nombre: "Rojo", valor: "#E11D48" },
  { nombre: "Rosa", valor: "#DB2777" },
  { nombre: "Azul", valor: "#0284C7" },
  { nombre: "Violeta", valor: "#7C3AED" },
  { nombre: "Verde", valor: "#047857" },
  { nombre: "Naranja", valor: "#C2410C" },
].map((c) => ({ ...c, valor: acentoLegible(c.valor) }));

export const DURACIONES = [15, 20, 30, 45, 60, 90, 120];

/** Horas de media en media hora, de 05:00 a 23:30. */
export const HORAS: string[] = Array.from({ length: 38 }, (_, i) => {
  const m = 5 * 60 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

export const MAX_SERVICIOS = 10;
export const MAX_NOMBRE_LOCAL = 40;
export const MAX_NOMBRE_SERVICIO = 40;

export const EJEMPLOS: Record<Rubro, { local: string; dueno: string }> = {
  peluqueria: { local: "Barbería Juan", dueno: "Juan" },
  unas: { local: "Uñas Carla", dueno: "Carla" },
  dentista: { local: "Dental Sonrisa", dueno: "Ana" },
};

export function serviciosDeRubro(rubro: Rubro): ServicioForm[] {
  return VERTICALES[rubro].serviciosBase.map(([nombre, precio]) => ({ nombre, precio: String(precio) }));
}

export function colorDeRubro(rubro: Rubro): string {
  return acentoLegible(VERTICALES[rubro].color);
}

export function formInicial(rubro: Rubro = "peluqueria"): FormAlta {
  return {
    rubro,
    nombre: "",
    telefono: "",
    nombreDueno: "",
    desde: "09:00",
    hasta: "20:00",
    dias: ["lun", "mar", "mie", "jue", "vie", "sab"],
    duracionMin: VERTICALES[rubro].duracionMin,
    servicios: serviciosDeRubro(rubro),
    color: colorDeRubro(rubro),
  };
}

/** ¿Los servicios son exactamente los de algún rubro (o sea, nadie los tocó)? */
export function serviciosSinTocar(servicios: ServicioForm[]): boolean {
  return RUBROS.some((r) => {
    const base = serviciosDeRubro(r);
    return base.length === servicios.length && base.every((b, i) => b.nombre === servicios[i].nombre && b.precio === servicios[i].precio);
  });
}

export function soloDigitos(t: string): string {
  return t.replace(/\D/g, "");
}

export function precioValido(t: string): number | null {
  const limpio = t.trim();
  if (!/^\d{1,5}$/.test(limpio)) return null;
  const n = Number(limpio);
  return n >= 1 && n <= 99999 ? n : null;
}

/** "Corte+barba Bs 30" si el botón de WhatsApp necesita un nombre más corto; si no, null. */
export function botonAcortado(s: ServicioForm): string | null {
  const precio = precioValido(s.precio);
  const nombre = s.nombre.trim().replace(/\s+/g, " ");
  if (precio == null || !nombre) return null;
  if (botonServicioCabe(nombre, precio)) return null;
  return tituloBotonServicio(sugerirNombreCorto(nombre, precio), precio);
}

export function validarAlta(f: FormAlta): ErroresAlta | null {
  const campos: ErroresAlta["campos"] = {};
  const nombre = f.nombre.trim();
  if (!nombre) campos.nombre = "Falta el nombre del local.";
  else if (largo(nombre) > MAX_NOMBRE_LOCAL) campos.nombre = `Muy largo: máximo ${MAX_NOMBRE_LOCAL} letras.`;

  const tel = soloDigitos(f.telefono);
  if (!tel) campos.telefono = "Falta el WhatsApp del dueño.";
  else if (tel.length !== 8) campos.telefono = "Un celular de Bolivia tiene 8 dígitos.";
  else if (!/^[67]/.test(tel)) campos.telefono = "Un celular de Bolivia empieza con 6 o 7.";

  const dueno = f.nombreDueno.trim();
  if (!dueno) campos.nombreDueno = "Falta el nombre del dueño.";
  else if (largo(dueno) > 30) campos.nombreDueno = "Muy largo: máximo 30 letras.";

  if (!f.dias.length) campos.horario = "Elige al menos un día.";
  else if (!HORAS.includes(f.desde) || !HORAS.includes(f.hasta)) campos.horario = "Revisa el horario.";
  else if (minutosDe(f.hasta) <= minutosDe(f.desde)) campos.horario = "La hora de cierre tiene que ser después de la de apertura.";
  else if (minutosDe(f.hasta) - minutosDe(f.desde) < f.duracionMin) campos.horario = "En ese horario no entra ni un turno.";
  if (!DURACIONES.includes(f.duracionMin)) campos.horario = "Revisa cuánto dura cada turno.";

  const filas: (string | null)[] = f.servicios.map((s) => {
    const n = s.nombre.trim();
    if (!n && !s.precio.trim()) return "Escribe el servicio y su precio, o quita la fila.";
    if (!n) return "Falta el nombre del servicio.";
    if (largo(n) > MAX_NOMBRE_SERVICIO) return `Muy largo: máximo ${MAX_NOMBRE_SERVICIO} letras.`;
    if (!s.precio.trim()) return "Falta el precio.";
    if (precioValido(s.precio) == null) return "El precio va en bolivianos, sin centavos.";
    return null;
  });
  const vistos = new Set<string>();
  f.servicios.forEach((s, i) => {
    const clave = s.nombre.trim().toLowerCase();
    if (!clave || filas[i]) return;
    if (vistos.has(clave)) filas[i] = "Este servicio ya está en la lista.";
    vistos.add(clave);
  });
  if (!f.servicios.length) campos.servicios = "Agrega al menos un servicio.";
  else if (f.servicios.length > MAX_SERVICIOS) campos.servicios = `Máximo ${MAX_SERVICIOS} servicios.`;

  const hay = Object.keys(campos).length > 0 || filas.some(Boolean);
  return hay ? { campos, filas } : null;
}

export function horarioDe(f: Pick<FormAlta, "desde" | "hasta" | "dias">): Horario {
  const h = {} as Horario;
  for (const d of DIAS_SEMANA) h[d.clave] = f.dias.includes(d.clave) ? [f.desde, f.hasta] : null;
  return h;
}

/** Los servicios listos para el motor (los incompletos se saltan). */
export function serviciosDelForm(f: FormAlta): Servicio[] {
  const lista: Servicio[] = [];
  f.servicios.forEach((s) => {
    const nombre = s.nombre.trim().replace(/\s+/g, " ");
    const precio = precioValido(s.precio);
    if (!nombre || precio == null) return;
    lista.push({
      id: lista.length + 1,
      nombre,
      nombreCorto: sugerirNombreCorto(nombre, precio),
      precioBs: precio,
      duracionMin: f.duracionMin,
      orden: lista.length,
    });
  });
  return lista.slice(0, MAX_SERVICIOS);
}

/** El local tal como lo vería el motor, con valores de ejemplo donde falta algo (para la vista previa). */
export function localDeForm(f: FormAlta): LocalCtx {
  const v = VERTICALES[f.rubro];
  const ej = EJEMPLOS[f.rubro];
  const servicios = serviciosDelForm(f);
  const horarioOk = f.dias.length > 0 && minutosDe(f.hasta) - minutosDe(f.desde) >= f.duracionMin;
  return {
    slug: "vista-previa",
    nombre: f.nombre.trim() || ej.local,
    rubro: f.rubro,
    emoji: v.emoji,
    unidad: v.unidad,
    unidades: v.unidades,
    pregunta: v.pregunta,
    nombreDueno: f.nombreDueno.trim() || ej.dueno,
    telefonoDueno: `+591 ${soloDigitos(f.telefono) || "70000000"}`,
    zona: "America/La_Paz",
    horario: horarioOk ? horarioDe(f) : horarioDe({ desde: "09:00", hasta: "20:00", dias: ["lun", "mar", "mie", "jue", "vie", "sab"] }),
    duracionMin: f.duracionMin,
    servicios: servicios.length
      ? servicios
      : v.serviciosBase.map(([nombre, precio], i) => ({
          id: i + 1,
          nombre,
          nombreCorto: sugerirNombreCorto(nombre, precio),
          precioBs: precio,
          duracionMin: f.duracionMin,
          orden: i,
        })),
  };
}

/** Lo que se manda a la API. */
export interface PedidoAlta {
  form: FormAlta;
}

export interface RespuestaAlta {
  ok: boolean;
  slug?: string;
  token?: string;
  errores?: ErroresAlta;
  error?: string;
}

/** "Corte · Bs 20" para listas cortas. */
export function lineaServicio(s: Servicio): string {
  return `${s.nombre} · Bs ${miles(s.precioBs)}`;
}
