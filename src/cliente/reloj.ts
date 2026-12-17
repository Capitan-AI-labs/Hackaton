"use client";
// Reloj del local en el celular: el servidor manda su "ahora" (de demo o
// real) y aquí avanza solo, sin depender de la hora del celular.

import { useEffect, useState } from "react";

export function desfase(ahoraServidor: number): number {
  return ahoraServidor - Date.now();
}

/** "Ahora" del local, refrescado cada `cadaMs`. */
export function useAhora(offset: number, cadaMs = 10_000): number {
  const [ahora, setAhora] = useState(() => Date.now() + offset);
  useEffect(() => {
    setAhora(Date.now() + offset);
    const t = setInterval(() => setAhora(Date.now() + offset), cadaMs);
    return () => clearInterval(t);
  }, [offset, cadaMs]);
  return ahora;
}

/** Movimiento reducido (prefers-reduced-motion). */
export function useMovimientoReducido(): boolean {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setR(m.matches);
    const h = () => setR(m.matches);
    m.addEventListener("change", h);
    return () => m.removeEventListener("change", h);
  }, []);
  return r;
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
