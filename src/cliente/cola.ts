// Cambios del peluquero que todavía no confirmó el servidor. La pantalla se
// dibuja aplicándolos encima del último estado confirmado: así cada toque
// responde al instante, y también sin señal. Puro (se puede probar).

import type { Bloqueo } from "@/engine/agenda";
import { MINUTO } from "@/engine/tiempo";
import type { Reserva, Servicio } from "@/engine/tipos";
import type { AccionApp } from "@/compartido/tipos-app";

export interface Op {
  cid: string;
  accion: AccionApp;
  /** Id provisorio de lo que crea (negativo). */
  tempId?: number;
  /** "Ahora" del local al tocar. */
  ahora: number;
}

export interface DatosVista {
  reservas: Reserva[];
  bloqueos: Bloqueo[];
  servicios: Servicio[];
  duracionMin: number;
}

function conEstado(reservas: Reserva[], id: number, estado: Reserva["estado"]): Reserva[] {
  return reservas.map((r) => (r.id === id ? { ...r, estado } : r));
}

export function aplicarOp(v: DatosVista, op: Op): DatosVista {
  const a = op.accion;
  switch (a.tipo) {
    case "llego":
      return { ...v, reservas: conEstado(v.reservas, a.id, "llego") };
    case "no_vino":
      return { ...v, reservas: conEstado(v.reservas, a.id, "no_vino") };
    case "cancelar":
      return { ...v, reservas: conEstado(v.reservas, a.id, "cancelada") };
    case "restaurar":
      return { ...v, reservas: conEstado(v.reservas, a.id, a.estado) };
    case "borrar":
      return { ...v, reservas: v.reservas.filter((r) => r.id !== a.id) };
    case "sin_reserva": {
      const s = v.servicios.find((x) => x.id === a.servicioId);
      if (!s || op.tempId == null) return v;
      const r: Reserva = {
        id: op.tempId,
        inicio: op.ahora,
        fin: op.ahora + v.duracionMin * MINUTO,
        servicioId: s.id,
        precioBs: s.precioBs,
        estado: "llego",
        origen: "sin_reserva",
        nombre: null,
        telefono: null,
        creado: op.ahora,
      };
      return { ...v, reservas: [...v.reservas, r] };
    }
    case "anotar": {
      const s = v.servicios.find((x) => x.id === a.servicioId);
      if (!s || op.tempId == null) return v;
      const r: Reserva = {
        id: op.tempId,
        inicio: a.inicio,
        fin: a.inicio + v.duracionMin * MINUTO,
        servicioId: s.id,
        precioBs: s.precioBs,
        estado: "reservada",
        origen: "peluquero",
        nombre: a.nombre.trim() || "Cliente",
        telefono: null,
        creado: op.ahora,
      };
      return { ...v, reservas: [...v.reservas, r].sort((x, y) => x.inicio - y.inicio) };
    }
    case "bloquear":
      if (op.tempId == null) return v;
      return { ...v, bloqueos: [...v.bloqueos, { id: op.tempId, inicio: a.inicio, fin: a.fin, motivo: "Ocupado" }] };
    case "desbloquear":
      return { ...v, bloqueos: v.bloqueos.filter((b) => b.id !== a.id) };
    case "precio":
      return { ...v, servicios: v.servicios.map((s) => (s.id === a.servicioId ? { ...s, precioBs: Math.round(a.precioBs) } : s)) };
  }
}

export function aplicarCola(v: DatosVista, cola: Op[]): DatosVista {
  return cola.reduce(aplicarOp, v);
}

/** Cambia ids provisorios por los reales en una acción por mandar. */
export function conIdsReales(a: AccionApp, mapa: Map<number, number>): AccionApp {
  if ("id" in a && typeof a.id === "number" && mapa.has(a.id)) return { ...a, id: mapa.get(a.id)! } as AccionApp;
  return a;
}

export function idDe(a: AccionApp): number | null {
  return "id" in a && typeof a.id === "number" ? a.id : null;
}
