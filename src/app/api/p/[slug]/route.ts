// App del peluquero: estado de "Hoy" y "Mi plata", y sus acciones.
//   GET  ?k=TOKEN
//   POST ?k=TOKEN  { cid, accion }

import type { NextRequest } from "next/server";
import type { AccionApp } from "@/compartido/tipos-app";
import { errorHttp, json } from "@/server/http";
import { baseDesde } from "@/server/red";
import { accionApp, cargarLocal, estadoApp } from "@/server/runtime";

export const dynamic = "force-dynamic";

const TIPOS = new Set(["llego", "no_vino", "cancelar", "restaurar", "sin_reserva", "borrar", "anotar", "bloquear", "desbloquear", "precio"]);
const ESTADOS = new Set(["reservada", "confirmada", "llego", "no_vino", "cancelada"]);

function numero(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function leerAccion(v: unknown): AccionApp | null {
  if (!v || typeof v !== "object") return null;
  const a = v as Record<string, unknown>;
  if (typeof a.tipo !== "string" || !TIPOS.has(a.tipo)) return null;
  switch (a.tipo) {
    case "llego":
    case "no_vino":
    case "cancelar":
    case "borrar":
    case "desbloquear":
      return numero(a.id) ? ({ tipo: a.tipo, id: a.id } as AccionApp) : null;
    case "restaurar":
      return numero(a.id) && typeof a.estado === "string" && ESTADOS.has(a.estado) ? ({ tipo: "restaurar", id: a.id, estado: a.estado } as AccionApp) : null;
    case "sin_reserva":
      return numero(a.servicioId) ? { tipo: "sin_reserva", servicioId: a.servicioId } : null;
    case "anotar":
      return numero(a.inicio) && numero(a.servicioId)
        ? { tipo: "anotar", inicio: a.inicio, servicioId: a.servicioId, nombre: typeof a.nombre === "string" ? a.nombre : "" }
        : null;
    case "bloquear":
      return numero(a.inicio) && numero(a.fin) && a.fin > a.inicio && a.fin - a.inicio <= 14 * 3_600_000
        ? { tipo: "bloquear", inicio: a.inicio, fin: a.fin }
        : null;
    case "precio":
      return numero(a.servicioId) && numero(a.precioBs) ? { tipo: "precio", servicioId: a.servicioId, precioBs: a.precioBs } : null;
  }
  return null;
}

export async function GET(req: NextRequest, ctx: RouteContext<"/api/p/[slug]">) {
  try {
    const { slug } = await ctx.params;
    const { fila } = cargarLocal(slug);
    if (req.nextUrl.searchParams.get("k") !== fila.token_privado) return json({ error: "Link no válido." }, 403);
    return json(estadoApp(fila, baseDesde(req.headers.get("host"))));
  } catch (e) {
    return errorHttp(e);
  }
}

export async function POST(req: NextRequest, ctx: RouteContext<"/api/p/[slug]">) {
  try {
    const { slug } = await ctx.params;
    const { fila } = cargarLocal(slug);
    if (req.nextUrl.searchParams.get("k") !== fila.token_privado) return json({ error: "Link no válido." }, 403);
    const cuerpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const accion = leerAccion(cuerpo?.accion);
    if (!accion) return json({ error: "Acción no válida." }, 400);
    const cid = typeof cuerpo?.cid === "string" && cuerpo.cid.length <= 64 ? cuerpo.cid : null;
    const r = accionApp(fila, accion, cid, baseDesde(req.headers.get("host")));
    return json(r, r.ok ? 200 : 409);
  } catch (e) {
    return errorHttp(e);
  }
}
