// El peluquero por WhatsApp (sección 5.5). Reglas simples, sin IA;
// se ignoran mayúsculas y tildes. Puro.

import { ACTIVAS, ocupadosDe, delDia } from "./agenda";
import { bs, cantidad, normalizar, primerNombre } from "./formato";
import { cierreDeHoy, esTurno, estaLibre, seSolapan, tramoDelDia, turnosDelDia } from "./horarios";
import { buscarServicio } from "./interpretar";
import { cifrasDelDia } from "./plata";
import { claveDia, cuandoEnFrase, hhmmDeMinutos, hora, MINUTO, msDeClaveYHora, sumarDias } from "./tiempo";
import type { Entrante, Intervalo, LocalCtx, Reserva, Saliente } from "./tipos";

export interface ContextoDueno {
  ahora: number;
  local: LocalCtx;
  /** Reservas desde hoy en adelante (cualquier estado). */
  reservas: Reserva[];
  bloqueos: Intervalo[];
  urlApp: string;
}

export type EfectoDueno =
  | { tipo: "bloquear"; inicio: number; fin: number; motivo: string }
  | { tipo: "anotar_reserva"; inicio: number; fin: number; nombre: string; servicioId: number; precioBs: number }
  | { tipo: "marcar_llego"; reservaIds: number[] }
  | { tipo: "evento"; nombre: "uso_dueno" };

export interface ResultadoDueno {
  salientes: Saliente[];
  efectos: EfectoDueno[];
}

const uso: EfectoDueno = { tipo: "evento", nombre: "uso_dueno" };

function texto(t: string, efectos: EfectoDueno[] = []): ResultadoDueno {
  return { salientes: [{ tipo: "texto", texto: t }], efectos: [uso, ...efectos] };
}

export function ayuda(ctx: ContextoDueno, saludo = true): string {
  const nombre = primerNombre(ctx.local.nombreDueno);
  return [
    saludo ? `Hola ${nombre} 👋 Esto me puedes escribir:` : "Esto me puedes escribir:",
    "• hoy → tu agenda",
    "• plata → lo que llevas hoy",
    "• ocupado 30 → no ofrezco horarios por 30 minutos",
    "• Luis 16:00 → anoto una reserva",
    "• cerrado hoy → no ofrezco más horarios hoy",
  ].join("\n");
}

function lista(xs: string[]): string {
  if (xs.length <= 1) return xs.join("");
  return `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`;
}

function pendientesHoy(ctx: ContextoDueno): Reserva[] {
  return delDia(ctx.reservas, ctx.ahora, ctx.local.zona)
    .filter((r) => ACTIVAS.has(r.estado))
    .sort((a, b) => a.inicio - b.inicio);
}

function nombreServicio(ctx: ContextoDueno, id: number | null): string {
  return ctx.local.servicios.find((s) => s.id === id)?.nombre ?? "";
}

export function agendaDeHoy(ctx: ContextoDueno): string {
  const { local, ahora } = ctx;
  const hoy = claveDia(ahora, local.zona);
  if (!tramoDelDia(local, hoy)) return "Hoy no atiendes.";
  const pendientes = pendientesHoy(ctx);
  const ocupados = ocupadosDe(ctx.reservas, ctx.bloqueos);
  const libres = turnosDelDia(local, hoy)
    .filter((s) => s >= ahora && estaLibre(s, local, ocupados))
    .map((s) => hora(s, local.zona));
  const lineas: string[] = [];
  if (pendientes.length === 0) lineas.push("Hoy no tienes reservas pendientes.");
  else {
    lineas.push(`Hoy tienes ${pendientes.length === 1 ? "1 reserva" : `${pendientes.length} reservas`}:`);
    for (const r of pendientes) lineas.push(`${hora(r.inicio, local.zona)} ${r.nombre ?? "Cliente"} · ${nombreServicio(ctx, r.servicioId)}`);
  }
  if (libres.length) lineas.push(`Libres: ${lista(libres)}.`);
  else if (cierreDeHoy(local, ahora)! > ahora) lineas.push("No te quedan horarios libres hoy.");
  return lineas.join("\n");
}

export function plataDeHoy(ctx: ContextoDueno): string {
  const c = cifrasDelDia(ctx.reservas, claveDia(ctx.ahora, ctx.local.zona), ctx.local.zona);
  const base = `Hoy llevas ${bs(c.monto)} con ${cantidad(c.cortes, ctx.local.unidad, ctx.local.unidades)}.`;
  if (c.noVino === 0) return base;
  return `${base} ${c.noVino === 1 ? "1 no vino" : `${c.noVino} no vinieron`}.`;
}

function minutosDe(n: string): number | null {
  const m = n.match(/^ocupad[oa]\s*(\d+(?:[.,]\d+)?)?\s*(horas?|hrs?|h|min\w*|m)?\b/);
  if (!m) return null;
  if (!m[1]) return m[2] && m[2].startsWith("h") ? 60 : 30;
  const valor = Number(m[1].replace(",", "."));
  const unidad = m[2] ?? "";
  if (unidad.startsWith("h")) return Math.round(valor * 60);
  if (unidad.startsWith("m")) return Math.round(valor);
  return valor <= 5 ? Math.round(valor * 60) : Math.round(valor);
}

function avisoConflictos(ctx: ContextoDueno, intervalo: Intervalo): string | null {
  const choques = pendientesHoy(ctx).filter((r) => seSolapan(intervalo, r));
  if (choques.length === 0) return null;
  return `Ojo: ${lista(choques.map((r) => `${r.nombre ?? "un cliente"} a las ${hora(r.inicio, ctx.local.zona)}`))} sigue en pie.`;
}

function ocupado(ctx: ContextoDueno, minutos: number): ResultadoDueno {
  const { local, ahora } = ctx;
  const fin = ahora + minutos * MINUTO;
  const lineas = [`Listo. No ofrezco horarios hasta las ${hora(fin, local.zona)}.`];
  const aviso = avisoConflictos(ctx, { inicio: ahora, fin });
  if (aviso) lineas.push(aviso);
  return texto(lineas.join("\n"), [{ tipo: "bloquear", inicio: ahora, fin, motivo: "Ocupado" }]);
}

function cerradoHoy(ctx: ContextoDueno): ResultadoDueno {
  const cierre = cierreDeHoy(ctx.local, ctx.ahora);
  if (cierre == null || cierre <= ctx.ahora) return texto("Hoy ya estás cerrado. Mañana sigo ofreciendo horarios.");
  const pendientes = pendientesHoy(ctx).filter((r) => r.inicio >= ctx.ahora);
  const lineas = ["Listo. Hoy ya no ofrezco más horarios."];
  if (pendientes.length) {
    lineas.push(
      `Ojo: todavía tienes ${pendientes.length === 1 ? "1 reserva" : `${pendientes.length} reservas`} hoy (${lista(
        pendientes.map((r) => `${hora(r.inicio, ctx.local.zona)} ${r.nombre ?? "Cliente"}`),
      )}).`,
    );
  }
  return texto(lineas.join("\n"), [{ tipo: "bloquear", inicio: ctx.ahora, fin: cierre, motivo: "Cerrado" }]);
}

/** "Luis 16:00", "Luis mañana 9", "Ana 17:30 barba" → reserva hablada. */
function anotar(ctx: ContextoDueno, n: string, original: string): ResultadoDueno | null {
  const m = n.match(/^([a-zñ]+(?:\s[a-zñ]+)?)\s+(manana\s+)?(?:a las\s+)?(\d{1,2})(?:(?::|\.|h)(\d{2}))?\s*(am|pm)?(.*)$/);
  if (!m) return null;
  const palabrasReservadas = new Set(["ocupado", "ocupada", "cerrado", "hoy", "plata", "hola"]);
  if (palabrasReservadas.has(m[1].split(" ")[0])) return null;
  const { local, ahora } = ctx;
  const nombreOriginal = original.trim().split(/\s+/).slice(0, m[1].split(" ").length).join(" ");
  const nombre = nombreOriginal.charAt(0).toUpperCase() + nombreOriginal.slice(1);
  let h = Number(m[3]);
  const min = m[4] ? Number(m[4]) : 0;
  if (m[5] === "pm" && h < 12) h += 12;
  const dia = m[2] ? sumarDias(claveDia(ahora, local.zona), 1) : claveDia(ahora, local.zona);
  const tramo = tramoDelDia(local, dia);
  if (!tramo) return texto(m[2] ? "Mañana no atiendes." : "Hoy no atiendes.");
  // Hora ambigua: 5 → 17:00 si las 5:00 están fuera del horario.
  let inicio = msDeClaveYHora(dia, hhmmDeMinutos(h * 60 + min), local.zona);
  if ((inicio < tramo[0] || inicio >= tramo[1]) && h < 12 && !m[5]) {
    inicio = msDeClaveYHora(dia, hhmmDeMinutos((h + 12) * 60 + min), local.zona);
  }
  const cuando = cuandoEnFrase(inicio, ahora, local.zona);
  if (inicio < tramo[0] || inicio >= tramo[1]) return texto(`A las ${hora(inicio, local.zona)} no atiendes.`);
  if (inicio + local.duracionMin * MINUTO <= ahora) return texto(`Las ${hora(inicio, local.zona)} ya pasaron. Si es para mañana, escribe: ${nombre} mañana ${hora(inicio, local.zona)}`);
  if (!esTurno(inicio, local)) {
    return texto(`Tus horarios son cada ${local.duracionMin} minutos. Prueba con ${hora(inicio - ((inicio - tramo[0]) % (local.duracionMin * MINUTO)), local.zona)}.`);
  }
  const intervalo = { inicio, fin: inicio + local.duracionMin * MINUTO };
  const choque = ctx.reservas.find(
    (r) => (ACTIVAS.has(r.estado) || (r.estado === "llego" && r.origen !== "sin_reserva")) && seSolapan(intervalo, r),
  );
  if (choque) return texto(`A las ${hora(inicio, local.zona)} ya tienes a ${choque.nombre ?? "un cliente"}.`);
  if (ctx.bloqueos.some((b) => seSolapan(intervalo, b))) return texto(`Las ${hora(inicio, local.zona)} están bloqueadas.`);
  const servicio = buscarServicio(m[6] ?? "", local.servicios) ?? [...local.servicios].sort((a, b) => a.orden - b.orden)[0];
  return texto(`Anotado: ${nombre}, ${cuando} · ${servicio.nombre}.`, [
    { tipo: "anotar_reserva", inicio, fin: intervalo.fin, nombre, servicioId: servicio.id, precioBs: servicio.precioBs },
  ]);
}

function vinieronTodos(ctx: ContextoDueno): ResultadoDueno {
  const sinMarcar = pendientesHoy(ctx).filter((r) => r.inicio < ctx.ahora);
  if (sinMarcar.length === 0) return texto(plataDeHoy(ctx));
  const c = cifrasDelDia(ctx.reservas, claveDia(ctx.ahora, ctx.local.zona), ctx.local.zona);
  const monto = c.monto + sinMarcar.reduce((a, r) => a + r.precioBs, 0);
  const cortes = c.cortes + sinMarcar.length;
  return texto(`Listo. Hoy hiciste ${bs(monto)} con ${cantidad(cortes, ctx.local.unidad, ctx.local.unidades)}.`, [
    { tipo: "marcar_llego", reservaIds: sinMarcar.map((r) => r.id) },
  ]);
}

export function responderDueno(entrante: Entrante, ctx: ContextoDueno): ResultadoDueno {
  if (entrante.tipo !== "texto") {
    if (entrante.id === "todos_si") return vinieronTodos(ctx);
    if (entrante.id === "revisar") return texto(`Revísalo en tu app 👉 ${ctx.urlApp}`);
    return texto(ayuda(ctx));
  }
  const original = entrante.texto;
  const n = normalizar(original);
  if (n === "hoy" || n === "agenda" || n === "mi agenda") return texto(agendaDeHoy(ctx));
  if (n === "plata" || n === "cuanto llevo" || n === "caja") return texto(plataDeHoy(ctx));
  if (/^cerrado( hoy)?$|^cierro( hoy)?$|^ya cerre$/.test(n)) return cerradoHoy(ctx);
  const minutos = minutosDe(n);
  if (minutos != null) return ocupado(ctx, Math.max(5, Math.min(minutos, 12 * 60)));
  if (/^si,? todos$/.test(n)) return vinieronTodos(ctx);
  const anotada = anotar(ctx, n, original);
  if (anotada) return anotada;
  if (/^(hola|buenas|buen dia|buenos dias|ayuda|menu|\?)/.test(n)) return texto(ayuda(ctx));
  return texto(`No te entendí.\n${ayuda(ctx, false)}`);
}
