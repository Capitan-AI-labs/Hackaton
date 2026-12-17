// "Reiniciar demo": vuelve a sembrar Barbería Juan y los locales de ejemplo.
// Los locales creados en /alta se conservan.

import { errorHttp, json } from "@/server/http";
import { reiniciarTodo } from "@/server/runtime";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    reiniciarTodo();
    return json({ ok: true });
  } catch (e) {
    return errorHttp(e);
  }
}
