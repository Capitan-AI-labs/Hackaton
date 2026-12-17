// Tiempo real (Server-Sent Events). Solo avisa QUÉ cambió; cada pantalla
// vuelve a pedir sus datos (con su token, si corresponde).

import type { NextRequest } from "next/server";
import { escuchar, type EventoBus } from "@/server/bus";
import { errorHttp } from "@/server/http";
import { cargarLocal } from "@/server/runtime";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/stream/[slug]">) {
  let fila;
  try {
    const { slug } = await ctx.params;
    fila = cargarLocal(slug).fila;
  } catch (e) {
    return errorHttp(e);
  }
  const slug = fila.slug;
  const codificar = new TextEncoder();
  let soltar: (() => void) | null = null;
  let latido: ReturnType<typeof setInterval> | null = null;

  const flujo = new ReadableStream<Uint8Array>({
    start(control) {
      const mandar = (evento: string, datos: object) => {
        try {
          control.enqueue(codificar.encode(`event: ${evento}\ndata: ${JSON.stringify(datos)}\n\n`));
        } catch {
          cerrar();
        }
      };
      const cerrar = () => {
        soltar?.();
        soltar = null;
        if (latido) clearInterval(latido);
        latido = null;
        try {
          control.close();
        } catch {}
      };
      // El id del local cambia al reiniciar el demo: se compara por slug.
      let tenantId = fila.id;
      soltar = escuchar((e: EventoBus) => {
        if (e.tipo === "reinicio") {
          try {
            tenantId = cargarLocal(slug).fila.id;
          } catch {}
          mandar("reinicio", {});
          return;
        }
        if (e.tenantId !== tenantId) return;
        if (e.tipo === "agenda") mandar("agenda", { motivo: e.motivo, reservaId: e.reservaId ?? null, primera: !!e.primera });
        else if (e.tipo === "mensaje") mandar("mensaje", { telefono: e.telefono });
      });
      control.enqueue(codificar.encode(`retry: 1500\nevent: hola\ndata: {}\n\n`));
      latido = setInterval(() => {
        try {
          control.enqueue(codificar.encode(`: latido\n\n`));
        } catch {
          cerrar();
        }
      }, 15_000);
      req.signal.addEventListener("abort", cerrar);
    },
    cancel() {
      soltar?.();
      if (latido) clearInterval(latido);
    },
  });

  return new Response(flujo, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
