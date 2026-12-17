// Manifest de la app del peluquero: se instala con el nombre y el color de su
// local, y abre directo en su link privado.

import type { NextRequest } from "next/server";
import { cargarLocal, NoEncontrado } from "@/server/runtime";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: RouteContext<"/p/[slug]/manifest.webmanifest">) {
  const { slug } = await ctx.params;
  let fila;
  try {
    fila = cargarLocal(slug).fila;
  } catch (e) {
    if (e instanceof NoEncontrado) return new Response("No existe", { status: 404 });
    throw e;
  }
  const k = req.nextUrl.searchParams.get("k");
  const conToken = k === fila.token_privado;
  const manifest = {
    name: fila.nombre,
    short_name: fila.nombre.length > 12 ? fila.nombre.split(/\s+/).slice(-1)[0] : fila.nombre,
    description: "Tu agenda y tu plata del día.",
    lang: "es",
    start_url: conToken ? `/p/${slug}?k=${k}` : `/p/${slug}`,
    scope: `/p/${slug}`,
    id: `/p/${slug}`,
    display: "standalone",
    orientation: "portrait",
    background_color: "#F5F4F0",
    theme_color: "#F5F4F0",
    icons: [
      { src: `/p/${slug}/icono/192`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `/p/${slug}/icono/512`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `/p/${slug}/icono/512`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
