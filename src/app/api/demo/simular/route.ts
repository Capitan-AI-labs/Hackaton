// Atajos del demo para mostrar, sin esperar, los mensajes que salen solos:
// recordatorio (5.4), "Buen día" y el cierre del día (5.5).

import type { NextRequest } from "next/server";
import { SLUG_DEMO } from "@/compartido/demo";
import { errorHttp, json, texto } from "@/server/http";
import { cargarLocal, mandarBuenDia, mandarCierre, mandarRecordatorio, proximaConTelefono } from "@/server/runtime";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const cuerpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const { fila } = cargarLocal(texto(cuerpo?.slug, 80) ?? SLUG_DEMO);
    switch (cuerpo?.accion) {
      case "recordatorio": {
        const r = proximaConTelefono(fila);
        if (!r) return json({ ok: false, mensaje: "Nadie tiene reserva pendiente por WhatsApp." });
        mandarRecordatorio(fila, r);
        return json({ ok: true, mensaje: `Recordatorio enviado a ${r.nombre ?? "el cliente"}.`, telefono: r.telefono });
      }
      case "cierre":
        mandarCierre(fila);
        return json({ ok: true, mensaje: "Resumen del día enviado al peluquero." });
      case "buen_dia":
        mandarBuenDia(fila);
        return json({ ok: true, mensaje: "Buen día enviado al peluquero." });
    }
    return json({ ok: false, mensaje: "Acción desconocida." }, 400);
  } catch (e) {
    return errorHttp(e);
  }
}
