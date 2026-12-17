"use client";
// Reloj del local en el celular: el servidor manda su "ahora" (de demo o
// real) y aquí avanza solo, sin depender de la hora del celular.

import { useEffect, useState, useSyncExternalStore } from "react";

export function desfase(ahoraServidor: number): number {
  return ahoraServidor - Date.now();
}

/** "Ahora" del local, refrescado cada `cadaMs`. Un cambio de desfase se ve al instante. */
export function useAhora(offset: number, cadaMs = 10_000): number {
  const [real, setReal] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setReal(Date.now()), cadaMs);
    return () => clearInterval(t);
  }, [cadaMs]);
  return real + offset;
}

const CONSULTA_REDUCIDO = "(prefers-reduced-motion: reduce)";

function suscribirReducido(avisar: () => void) {
  const m = window.matchMedia(CONSULTA_REDUCIDO);
  m.addEventListener("change", avisar);
  return () => m.removeEventListener("change", avisar);
}

/** Movimiento reducido (prefers-reduced-motion). */
export function useMovimientoReducido(): boolean {
  return useSyncExternalStore(
    suscribirReducido,
    () => window.matchMedia(CONSULTA_REDUCIDO).matches,
    () => false,
  );
}

/** Fase 0..1 que gira una vez por segundo (para los puntitos de "escribiendo…"). */
export function useFase(activa: boolean): number {
  const [fase, setFase] = useState(0);
  useEffect(() => {
    if (!activa) return;
    let id = 0;
    const t0 = performance.now();
    const paso = (t: number) => {
      setFase(((t - t0) % 1000) / 1000);
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [activa]);
  return fase;
}
