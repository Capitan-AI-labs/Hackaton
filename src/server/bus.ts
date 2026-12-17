// Bus de eventos en memoria para el tiempo real (SSE). Uno por proceso.
import { EventEmitter } from "node:events";

export type EventoBus =
  | {
      tipo: "agenda";
      tenantId: number;
      motivo: "reserva_nueva" | "cancelada" | "cambio" | "estado" | "bloqueo" | "precio";
      reservaId?: number;
      origen?: string;
      nombre?: string | null;
      inicio?: number;
      primera?: boolean;
    }
  | { tipo: "mensaje"; tenantId: number; telefono: string }
  | { tipo: "reinicio"; tenantId: number | null };

declare global {
  var __capitanBus: EventEmitter | undefined;
}

function bus(): EventEmitter {
  if (!globalThis.__capitanBus) {
    globalThis.__capitanBus = new EventEmitter();
    globalThis.__capitanBus.setMaxListeners(500);
  }
  return globalThis.__capitanBus;
}

export function emitir(e: EventoBus) {
  bus().emit("evento", e);
}

export function escuchar(fn: (e: EventoBus) => void): () => void {
  bus().on("evento", fn);
  return () => bus().off("evento", fn);
}
