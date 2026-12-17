// La agenda del día para la pestaña "Hoy". Pura: la usan el servidor y el
// celular del peluquero (para cambiar la pantalla antes de guardar).

import { cierreDeHoy, seSolapan, tramoDelDia, turnosDelDia } from "./horarios";
import { claveDia, MINUTO } from "./tiempo";
import type { Intervalo, LocalCtx, Reserva } from "./tipos";

export const ACTIVAS = new Set(["reservada", "confirmada"]);

export interface Bloqueo extends Intervalo {
  id: number;
  motivo: string;
}

export type FilaAgenda =
  | { tipo: "reserva"; inicio: number; reserva: Reserva }
  | { tipo: "libre"; inicio: number }
  | { tipo: "ocupado"; inicio: number; bloqueo: Bloqueo };

type LocalAgenda = Pick<LocalCtx, "horario" | "zona" | "duracionMin">;

export function delDia(reservas: Reserva[], ahora: number, zona: string): Reserva[] {
  const hoy = claveDia(ahora, zona);
  return reservas.filter((r) => claveDia(r.inicio, zona) === hoy);
}

/** La reserva pendiente más próxima de hoy (aunque su hora ya haya pasado). */
export function siguiente(reservas: Reserva[], ahora: number, zona: string): Reserva | null {
  const pendientes = delDia(reservas, ahora, zona)
    .filter((r) => ACTIVAS.has(r.estado))
    .sort((a, b) => a.inicio - b.inicio);
  return pendientes[0] ?? null;
}

/** Hace más de 10 minutos que debía llegar. */
export function estaEsperando(r: Reserva, ahora: number): boolean {
  return ahora > r.inicio + 10 * MINUTO;
}

/**
 * Filas de "Más tarde": desde ahora hasta el cierre. Reservas pendientes,
 * horarios libres y bloqueados. Los atendidos no se listan (ya están en la plata).
 */
export function filasMasTarde(
  local: LocalAgenda,
  reservas: Reserva[],
  bloqueos: Bloqueo[],
  ahora: number,
  excluirId: number | null,
): FilaAgenda[] {
  const hoy = claveDia(ahora, local.zona);
  const pendientes = delDia(reservas, ahora, local.zona).filter((r) => ACTIVAS.has(r.estado) && r.id !== excluirId);
  const ocupanTurno = delDia(reservas, ahora, local.zona).filter(
    (r) => (ACTIVAS.has(r.estado) || (r.estado === "llego" && r.origen !== "sin_reserva")),
  );
  const filas: FilaAgenda[] = [];
  for (const r of pendientes) {
    if (r.inicio >= ahora - 0) filas.push({ tipo: "reserva", inicio: r.inicio, reserva: r });
  }
  const dur = local.duracionMin * MINUTO;
  for (const s of turnosDelDia(local, hoy)) {
    if (s < ahora) continue;
    const intervalo = { inicio: s, fin: s + dur };
    if (ocupanTurno.some((r) => seSolapan(intervalo, r))) continue;
    const b = bloqueos.find((x) => seSolapan(intervalo, x));
    if (b) filas.push({ tipo: "ocupado", inicio: s, bloqueo: b });
    else filas.push({ tipo: "libre", inicio: s });
  }
  return filas.sort((a, b) => a.inicio - b.inicio);
}

export function cerradoAhora(local: LocalAgenda, ahora: number): boolean {
  const t = tramoDelDia(local, claveDia(ahora, local.zona));
  if (!t) return true;
  return ahora >= t[1];
}

export function minutosParaCierre(local: LocalAgenda, ahora: number): number | null {
  const c = cierreDeHoy(local, ahora);
  return c == null ? null : Math.round((c - ahora) / MINUTO);
}

/** Lo que cuenta como ocupado para ofrecer horarios. */
export function ocupadosDe(reservas: Reserva[], bloqueos: Intervalo[]): Intervalo[] {
  return [
    ...reservas
      .filter((r) => ACTIVAS.has(r.estado) || (r.estado === "llego" && r.origen !== "sin_reserva"))
      .map((r) => ({ inicio: r.inicio, fin: r.fin })),
    ...bloqueos.map((b) => ({ inicio: b.inicio, fin: b.fin })),
  ];
}
