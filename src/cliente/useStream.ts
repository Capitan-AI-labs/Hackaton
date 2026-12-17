"use client";
// Tiempo real: escucha /api/stream/:slug (Server-Sent Events). El navegador
// reconecta solo; cada vez que conecta llega "hola" para ponerse al día.

import { useEffect, useEffectEvent } from "react";

export type EventoStream =
  | { tipo: "hola" }
  | { tipo: "agenda"; motivo: string; reservaId: number | null; primera: boolean }
  | { tipo: "mensaje"; telefono: string }
  | { tipo: "reinicio" };

export function useStream(slug: string, onEvento: (e: EventoStream) => void) {
  const alRecibir = useEffectEvent(onEvento);
  useEffect(() => {
    const es = new EventSource(`/api/stream/${encodeURIComponent(slug)}`);
    const tipos = ["hola", "agenda", "mensaje", "reinicio"] as const;
    const manejadores = tipos.map((tipo) => {
      const h = (ev: MessageEvent) => {
        let datos: object = {};
        try {
          datos = JSON.parse(ev.data || "{}");
        } catch {}
        alRecibir({ tipo, ...datos } as EventoStream);
      };
      es.addEventListener(tipo, h);
      return [tipo, h] as const;
    });
    return () => {
      for (const [tipo, h] of manejadores) es.removeEventListener(tipo, h);
      es.close();
    };
  }, [slug]);
}
