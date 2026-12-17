// Alta de un local: POST { form } → { ok, slug, token } o { ok: false, errores }.

import type { NextRequest } from "next/server";
import { colorDeRubro, DIAS_SEMANA, DURACIONES, validarAlta, type FormAlta, type RespuestaAlta } from "@/compartido/alta";
import type { DiaClave } from "@/engine/tiempo";
import type { Rubro } from "@/engine/tipos";
import { RUBROS, VERTICALES } from "@/engine/verticales";
import { errorHttp, json } from "@/server/http";
import { crearLocal } from "@/server/runtime";

export const dynamic = "force-dynamic";

function cadena(v: unknown, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

/** Lee el formulario sin confiar en nada de lo que llega. */
function leerForm(v: unknown): FormAlta | null {
  if (!v || typeof v !== "object") return null;
  const f = v as Record<string, unknown>;
  if (typeof f.rubro !== "string" || !(RUBROS as string[]).includes(f.rubro)) return null;
  const rubro = f.rubro as Rubro;
  const claves = new Set<string>(DIAS_SEMANA.map((d) => d.clave));
  const dias = Array.isArray(f.dias) ? [...new Set(f.dias.filter((d): d is DiaClave => typeof d === "string" && claves.has(d)))] : [];
  const servicios = Array.isArray(f.servicios)
    ? f.servicios.slice(0, 20).map((s) => {
        const x = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
        return { nombre: cadena(x.nombre, 80), precio: cadena(x.precio, 10) };
      })
    : [];
  const color = typeof f.color === "string" && /^#[0-9a-fA-F]{6}$/.test(f.color) ? f.color : colorDeRubro(rubro);
  const duracionMin = typeof f.duracionMin === "number" && DURACIONES.includes(f.duracionMin) ? f.duracionMin : VERTICALES[rubro].duracionMin;
  return {
    rubro,
    nombre: cadena(f.nombre, 80),
    telefono: cadena(f.telefono, 20),
    nombreDueno: cadena(f.nombreDueno, 60),
    desde: cadena(f.desde, 5),
    hasta: cadena(f.hasta, 5),
    dias,
    duracionMin,
    servicios,
    color,
  };
}

export async function POST(req: NextRequest) {
  try {
    const cuerpo = (await req.json().catch(() => null)) as { form?: unknown } | null;
    const form = leerForm(cuerpo?.form);
    if (!form) return json({ ok: false, error: "Faltan datos." } satisfies RespuestaAlta, 400);
    const errores = validarAlta(form);
    if (errores) return json({ ok: false, errores } satisfies RespuestaAlta, 400);
    const fila = crearLocal(form);
    return json({ ok: true, slug: fila.slug, token: fila.token_privado } satisfies RespuestaAlta);
  } catch (e) {
    return errorHttp(e);
  }
}
