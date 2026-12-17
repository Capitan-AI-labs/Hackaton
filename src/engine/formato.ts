// Formatos y normalización de texto. Puro.

import { largo, LIMITES } from "./limites";

/** "Bs 1.240" — sin decimales, miles con punto. */
export function bs(monto: number): string {
  return `Bs ${miles(monto)}`;
}

export function miles(n: number): string {
  const entero = Math.round(n);
  const signo = entero < 0 ? "-" : "";
  return signo + String(Math.abs(entero)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Minúsculas, sin tildes, sin signos, espacios simples. */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    // "16.30" y "16h30" → "16:30" (las horas conservan los dos puntos).
    .replace(/(\d)\s?[.h]\s?(\d{2})\b/g, "$1:$2")
    .replace(/[¿?¡!.,;"'()*_~👋✅💈💅🦷🙏👍]/gu, " ")
    .replace(/:(?!\d)|(?<!\d):/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function capitalizar(t: string): string {
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

/** Primer nombre: "Juan Pérez" → "Juan". */
export function primerNombre(nombre: string): string {
  return (nombre || "").trim().split(/\s+/)[0] ?? "";
}

/** Plural simple con la palabra del rubro: 1 corte, 9 cortes. */
export function cantidad(n: number, unidad: string, unidades: string): string {
  return `${n} ${n === 1 ? unidad : unidades}`;
}

/** Texto del botón de servicio: "Corte Bs 20". */
export function tituloBotonServicio(nombreCorto: string, precio: number): string {
  return `${nombreCorto} Bs ${miles(precio)}`;
}

/** Nombre corto sugerido para que el botón entre en 20 caracteres. */
export function sugerirNombreCorto(nombre: string, precio: number): string {
  let corto = nombre.trim().replace(/\s+y\s+/gi, "+").replace(/\s*\+\s*/g, "+");
  const sufijo = ` Bs ${miles(precio)}`;
  const max = LIMITES.caracteresBoton - largo(sufijo);
  if (largo(corto) <= max) return corto;
  // Recorta palabra por palabra.
  const palabras = corto.split(" ");
  while (palabras.length > 1 && largo(palabras.join(" ")) > max) palabras.pop();
  corto = palabras.join(" ");
  if (largo(corto) > max) corto = Array.from(corto).slice(0, max).join("");
  return corto;
}

export function botonServicioCabe(nombreCorto: string, precio: number): boolean {
  return largo(tituloBotonServicio(nombreCorto, precio)) <= LIMITES.caracteresBoton;
}

/** Slug para URLs: "Uñas Carla" → "unas-carla". */
export function slugDe(nombre: string): string {
  return (
    nombre
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "local"
  );
}

// ---------- Color ----------

function canal(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function hexARgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}

export function rgbAHex([r, g, b]: [number, number, number]): string {
  return "#" + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function luminancia(hex: string): number {
  const [r, g, b] = hexARgb(hex);
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

export function contraste(a: string, b: string): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  const [claro, oscuro] = la > lb ? [la, lb] : [lb, la];
  return (claro + 0.05) / (oscuro + 0.05);
}

/** Regla del acento: si el blanco no llega a 4,5:1, oscurecer hasta cumplir. */
export function acentoLegible(hex: string, minimo = 4.5): string {
  let rgb = hexARgb(hex);
  let actual = rgbAHex(rgb);
  for (let i = 0; i < 60 && contraste(actual, "#FFFFFF") < minimo; i++) {
    rgb = [rgb[0] * 0.96, rgb[1] * 0.96, rgb[2] * 0.96];
    actual = rgbAHex(rgb);
  }
  return actual;
}
