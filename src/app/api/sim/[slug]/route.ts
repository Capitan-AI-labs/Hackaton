// Simulador de WhatsApp: historial del chat y mensajes que entran.
//   GET  ?tel=...            chat del cliente (o ?rol=dueno, chat del peluquero)
//   POST { tel, nombre, entrante } | { rol: "dueno", entrante }
//   DELETE ?tel=...          borra ese chat (para empezar de nuevo)

import type { NextRequest } from "next/server";
import type { Entrante } from "@/engine/tipos";
import { db } from "@/server/db";
import { errorHttp, json, texto } from "@/server/http";
import { borrarChat } from "@/server/repo";
import { cargarLocal, estadoChat, procesarCliente, procesarDueno, telefonoDueno } from "@/server/runtime";

export const dynamic = "force-dynamic";

function leerEntrante(v: unknown): Entrante | null {
  if (!v || typeof v !== "object") return null;
  const e = v as Record<string, unknown>;
  if (e.tipo === "texto") {
    const t = texto(e.texto, 500);
    return t ? { tipo: "texto", texto: t } : null;
  }
  if (e.tipo === "boton" || e.tipo === "lista") {
    const id = texto(e.id, 80);
    const titulo = texto(e.titulo, 80);
    return id && titulo ? { tipo: e.tipo, id, titulo } : null;
  }
  return null;
}

export async function GET(req: NextRequest, ctx: RouteContext<"/api/sim/[slug]">) {
  try {
    const { slug } = await ctx.params;
    const { fila } = cargarLocal(slug);
    const p = req.nextUrl.searchParams;
    const tel = p.get("rol") === "dueno" ? telefonoDueno(fila) : texto(p.get("tel"), 30);
    if (!tel) return json({ error: "Falta el teléfono." }, 400);
    return json(estadoChat(fila, tel, Number(p.get("desde") ?? 0) || 0));
  } catch (e) {
    return errorHttp(e);
  }
}

export async function POST(req: NextRequest, ctx: RouteContext<"/api/sim/[slug]">) {
  try {
    const { slug } = await ctx.params;
    const cuerpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const entrante = leerEntrante(cuerpo?.entrante);
    if (!entrante) return json({ error: "Mensaje vacío." }, 400);
    if (cuerpo?.rol === "dueno") return json(procesarDueno(slug, entrante));
    const tel = texto(cuerpo?.tel, 30);
    const nombre = texto(cuerpo?.nombre, 40) ?? "Cliente";
    if (!tel) return json({ error: "Falta el teléfono." }, 400);
    return json(procesarCliente(slug, tel, nombre, entrante));
  } catch (e) {
    return errorHttp(e);
  }
}

export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/sim/[slug]">) {
  try {
    const { slug } = await ctx.params;
    const { fila } = cargarLocal(slug);
    const p = req.nextUrl.searchParams;
    const tel = p.get("rol") === "dueno" ? telefonoDueno(fila) : texto(p.get("tel"), 30);
    if (!tel) return json({ error: "Falta el teléfono." }, 400);
    borrarChat(db(), fila.id, tel);
    return json({ ok: true });
  } catch (e) {
    return errorHttp(e);
  }
}
