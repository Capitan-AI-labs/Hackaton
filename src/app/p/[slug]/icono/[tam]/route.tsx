// Ícono de la app del peluquero: su color y la inicial de su local.
// Sin red: la letra se dibuja con Geist desde node_modules.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { cargarLocal, NoEncontrado } from "@/server/runtime";

export const dynamic = "force-dynamic";

const TAMANOS = new Set([180, 192, 512]);
let fuente: Promise<Buffer> | null = null;

/** "Barbería Juan" → "J": la última palabra suele ser la que lo distingue. */
export function inicialDe(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter((p) => /\p{L}/u.test(p));
  const ultima = palabras[palabras.length - 1] ?? nombre;
  return (Array.from(ultima.replace(/[^\p{L}\p{N}]/gu, ""))[0] ?? "C").toUpperCase();
}

export async function GET(_req: NextRequest, ctx: RouteContext<"/p/[slug]/icono/[tam]">) {
  const { slug, tam } = await ctx.params;
  const lado = Number(tam);
  if (!TAMANOS.has(lado)) return new Response("No existe", { status: 404 });
  let fila;
  try {
    fila = cargarLocal(slug).fila;
  } catch (e) {
    if (e instanceof NoEncontrado) return new Response("No existe", { status: 404 });
    throw e;
  }
  fuente ??= readFile(path.join(process.cwd(), "node_modules/geist/dist/fonts/geist-sans/Geist-Bold.ttf"));
  const datos = await fuente;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: fila.color,
          color: "#FFFFFF",
          fontFamily: "Geist",
          fontSize: lado * 0.5,
          fontWeight: 700,
          letterSpacing: "-0.04em",
        }}
      >
        {inicialDe(fila.nombre)}
      </div>
    ),
    {
      width: lado,
      height: lado,
      fonts: [{ name: "Geist", data: datos.buffer.slice(datos.byteOffset, datos.byteOffset + datos.byteLength) as ArrayBuffer, weight: 700, style: "normal" }],
      headers: { "Cache-Control": "public, max-age=3600" },
    },
  );
}
