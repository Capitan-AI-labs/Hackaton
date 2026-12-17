// Plantillas de rubro: vocabulario y valores por defecto. Datos, no código.

import type { Rubro, Vertical } from "./tipos";

export const VERTICALES: Record<Rubro, Vertical> = {
  peluqueria: {
    emoji: "💈",
    nombre: "Peluquería",
    unidad: "corte",
    unidades: "cortes",
    pregunta: "¿Qué te hacemos?",
    serviciosBase: [
      ["Corte", 20],
      ["Corte y barba", 30],
      ["Barba", 10],
    ],
    duracionMin: 30,
    color: "#E11D48",
  },
  unas: {
    emoji: "💅",
    nombre: "Uñas",
    unidad: "turno",
    unidades: "turnos",
    pregunta: "¿Qué te hacemos?",
    serviciosBase: [
      ["Manicure", 40],
      ["Pedicure", 50],
      ["Acrílicas", 120],
    ],
    duracionMin: 60,
    color: "#DB2777",
  },
  dentista: {
    emoji: "🦷",
    nombre: "Dentista",
    unidad: "cita",
    unidades: "citas",
    pregunta: "¿Motivo de la cita?",
    serviciosBase: [
      ["Consulta", 100],
      ["Limpieza", 200],
    ],
    duracionMin: 30,
    color: "#0284C7",
  },
};

export const RUBROS: Rubro[] = ["peluqueria", "unas", "dentista"];

export function vertical(rubro: string): Vertical {
  return VERTICALES[(rubro as Rubro) in VERTICALES ? (rubro as Rubro) : "peluqueria"];
}
