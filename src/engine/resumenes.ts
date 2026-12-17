// Mensajes que el sistema manda solo: recordatorio al cliente, buen día y
// cierre al peluquero. Puros.

import { ACTIVAS, delDia } from "./agenda";
import { bs, cantidad, primerNombre } from "./formato";
import { cifrasDelDia } from "./plata";
import { claveDia, hora, MINUTO } from "./tiempo";
import type { LocalCtx, Reserva, Saliente } from "./tipos";

/** Recordatorio una hora antes (5.4). */
export function recordatorio(r: Reserva, local: LocalCtx): Saliente {
  const nombre = primerNombre(r.nombre ?? "") || "Hola";
  return {
    tipo: "botones",
    texto: `${nombre}, te esperamos a las ${hora(r.inicio, local.zona)} en ${local.nombre}.`,
    botones: [
      { id: `voy:${r.id}`, titulo: "Voy" },
      { id: `novoy:${r.id}`, titulo: "No voy" },
    ],
  };
}

/** ¿Toca mandar recordatorio? Una hora antes, y solo si reservó con tiempo. */
export function tocaRecordatorio(r: Reserva, ahora: number): boolean {
  if (r.estado !== "reservada" || !r.telefono) return false;
  const falta = r.inicio - ahora;
  if (falta <= 0 || falta > 60 * MINUTO) return false;
  return r.inicio - r.creado >= 90 * MINUTO;
}

/** 8:30: "Buen día Juan. Hoy tienes 6 reservas, la primera a las 9:30." */
export function buenDia(local: LocalCtx, reservas: Reserva[], ahora: number): Saliente {
  const nombre = primerNombre(local.nombreDueno);
  const pendientes = delDia(reservas, ahora, local.zona)
    .filter((r) => ACTIVAS.has(r.estado))
    .sort((a, b) => a.inicio - b.inicio);
  if (pendientes.length === 0) return { tipo: "texto", texto: `Buen día ${nombre}. Hoy todavía no tienes reservas.` };
  const primera = hora(pendientes[0].inicio, local.zona);
  if (pendientes.length === 1) return { tipo: "texto", texto: `Buen día ${nombre}. Hoy tienes 1 reserva, a las ${primera}.` };
  return { tipo: "texto", texto: `Buen día ${nombre}. Hoy tienes ${pendientes.length} reservas, la primera a las ${primera}.` };
}

/** Al cierre: "Hoy hiciste Bs 180 con 9 cortes. 1 no vino." y, si quedó algo sin marcar, "¿Vinieron todos?". */
export function cierreDelDia(local: LocalCtx, reservas: Reserva[], ahora: number): Saliente[] {
  const c = cifrasDelDia(reservas, claveDia(ahora, local.zona), local.zona);
  const faltas = c.noVino === 0 ? "Nadie faltó." : c.noVino === 1 ? "1 no vino." : `${c.noVino} no vinieron.`;
  const salientes: Saliente[] = [
    { tipo: "texto", texto: `Hoy hiciste ${bs(c.monto)} con ${cantidad(c.cortes, local.unidad, local.unidades)}. ${faltas}` },
  ];
  const sinMarcar = delDia(reservas, ahora, local.zona).filter((r) => ACTIVAS.has(r.estado) && r.inicio < ahora);
  if (sinMarcar.length > 0) {
    salientes.push({
      tipo: "botones",
      texto: "¿Vinieron todos?",
      botones: [
        { id: "todos_si", titulo: "Sí, todos" },
        { id: "revisar", titulo: "Revisar" },
      ],
    });
  }
  return salientes;
}
