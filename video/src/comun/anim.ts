// Ayudas de animación: todo sale del número de cuadro (nada de relojes).
import { Easing, interpolate } from "remotion";

/** La curva única de la app (sección 10): cubic-bezier(0.16, 1, 0.3, 1). */
export const CURVA = Easing.bezier(0.16, 1, 0.3, 1);
/** Para el dedo: arranca y frena suave. */
export const VIAJE_SUAVE = Easing.bezier(0.45, 0, 0.2, 1);

/** 0 → 1 entre `desde` y `desde + dur`, con curva. */
export function prog(f: number, desde: number, dur: number, easing: (t: number) => number = CURVA): number {
  if (dur <= 0) return f >= desde ? 1 : 0;
  return interpolate(f, [desde, desde + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });
}

/** Lineal, sin curva. */
export function lineal(f: number, desde: number, dur: number): number {
  return prog(f, desde, dur, (t) => t);
}

/** Visible entre dos cuadros con fundido de entrada y de salida. */
export function ventana(f: number, desde: number, hasta: number, entra = 8, sale = 6): number {
  if (f < desde || f >= hasta) return 0;
  return Math.min(prog(f, desde, entra), 1 - prog(f, hasta - sale, sale));
}

export function mezcla(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Pulso del monto (10.1): escala 1,04 → 1 en 12 cuadros. */
export function pulso(f: number, desde: number): number {
  if (f < desde) return 1;
  return 1 + 0.04 * (1 - prog(f, desde, 12));
}
