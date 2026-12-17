// Mensajes que salen solos: recordatorio una hora antes (5.4), "Buen día" a
// las 8:30 y el resumen al cierre (5.5). Corre cada 20 s dentro del servidor.

import { tocaRecordatorio } from "@/engine/resumenes";
import { claveDia, DIA, inicioDelDia, msDeClaveYHora, HORA } from "@/engine/tiempo";
import { tramoDelDia } from "@/engine/horarios";
import { db, escribirMeta, leerMeta } from "./db";
import { ahoraDe } from "./reloj";
import { localCtx, reservasEntre, todosLosLocales } from "./repo";
import { mandarBuenDia, mandarCierre, mandarRecordatorio } from "./runtime";

declare global {
  var __capitanProgramador: ReturnType<typeof setInterval> | undefined;
}

const CADA_MS = 20_000;

export function revisar(realAhora = Date.now()) {
  const d = db();
  for (const fila of todosLosLocales(d)) {
    try {
      const ahora = ahoraDe(d, fila, realAhora);
      const local = localCtx(d, fila);
      const clave = claveDia(ahora, fila.zona_horaria);
      const desde = inicioDelDia(ahora, fila.zona_horaria);

      // Recordatorios: una hora antes, solo si reservó con 90 minutos o más.
      const pendientes = reservasEntre(d, fila.id, desde, desde + 2 * DIA);
      const sinAviso = d.prepare("SELECT id FROM appointments WHERE tenant_id = ? AND recordatorio = 0 AND inicio >= ?").all(fila.id, desde) as { id: number }[];
      const ids = new Set(sinAviso.map((x) => x.id));
      for (const r of pendientes) {
        if (ids.has(r.id) && tocaRecordatorio(r, ahora)) mandarRecordatorio(fila, r);
      }

      // Buen día a las 8:30 (solo dentro de la hora siguiente).
      const tramo = tramoDelDia(local, clave);
      if (tramo) {
        const ochoYMedia = msDeClaveYHora(clave, "08:30", fila.zona_horaria);
        const claveBuenDia = `buen_dia:${fila.id}:${clave}`;
        if (ahora >= ochoYMedia && ahora < ochoYMedia + HORA && !leerMeta(d, claveBuenDia)) {
          escribirMeta(d, claveBuenDia, "1");
          mandarBuenDia(fila);
        }
        // Cierre del día: al llegar la hora de cierre (dentro de las 2 horas siguientes).
        const cierre = tramo[1];
        const claveCierre = `cierre:${fila.id}:${clave}`;
        if (ahora >= cierre && ahora < cierre + 2 * HORA && !leerMeta(d, claveCierre)) {
          escribirMeta(d, claveCierre, "1");
          mandarCierre(fila);
        }
      }
    } catch (e) {
      console.error("[programador]", fila.slug, e);
    }
  }
}

export function arrancarProgramador() {
  if (globalThis.__capitanProgramador) return;
  globalThis.__capitanProgramador = setInterval(() => revisar(), CADA_MS);
  // No mantiene vivo el proceso por sí solo.
  globalThis.__capitanProgramador.unref?.();
}
