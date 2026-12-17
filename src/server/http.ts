// Ayudas para las rutas de la API.

import { NoEncontrado } from "./runtime";

export function json(datos: unknown, status = 200) {
  return Response.json(datos, { status, headers: { "Cache-Control": "no-store" } });
}

export function errorHttp(e: unknown) {
  if (e instanceof NoEncontrado) return json({ error: "No existe ese local." }, 404);
  console.error(e);
  return json({ error: "No se pudo guardar. Reintentando…" }, 500);
}

export function texto(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t || t.length > max) return null;
  return t;
}
