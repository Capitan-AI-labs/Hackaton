// El runtime une las piezas: Canal → Motor (puro) → SQLite → tiempo real.
// Todo cambio pasa por aquí, dentro de una transacción, y al terminar avisa
// por el bus para que las pantallas abiertas se actualicen solas.

import { ACTIVAS, ocupadosDe } from "@/engine/agenda";
import { responderDueno, type EfectoDueno } from "@/engine/dueno";
import { botonServicioCabe, sugerirNombreCorto } from "@/engine/formato";
import { estaLibre, esTurno } from "@/engine/horarios";
import { responder } from "@/engine/motor";
import { calcularPlata } from "@/engine/plata";
import { buenDia, cierreDelDia, recordatorio } from "@/engine/resumenes";
import { DIA, inicioDelDia, MINUTO } from "@/engine/tiempo";
import type { Efecto, Entrante, LocalCtx, Reserva, Saliente } from "@/engine/tipos";
import { vertical } from "@/engine/verticales";
import { enviar } from "@/canal/Channel";
import { SimulatorChannel } from "@/canal/SimulatorChannel";
import { horarioDe, serviciosDelForm, soloDigitos, type FormAlta } from "@/compartido/alta";
import type { AccionApp, EstadoApp, EstadoChat, LocalVista, RespuestaAccion } from "@/compartido/tipos-app";
import { emitir, type EventoBus } from "./bus";
import { db, type DB } from "./db";
import { insertarLocal, type FilaLocal } from "./locales";
import { basePorDefecto } from "./red";
import { ahoraDe } from "./reloj";
import {
  asegurarCliente,
  bloqueosEntre,
  cambiarEstado,
  clienteCtx,
  esConflictoDeHorario,
  guardarConversacion,
  guardarMensaje,
  insertarCita,
  leerConversacion,
  localCtx,
  localPorSlug,
  mensajesDe,
  registrarEvento,
  reservaPorId,
  reservasEntre,
} from "./repo";
import { reiniciarDemo } from "./semilla";

export class NoEncontrado extends Error {}

// ---------------------------------------------------------------------------
// Versión por local: crece con cada cambio
// ---------------------------------------------------------------------------

declare global {
  var __capitanVersiones: Map<number, number> | undefined;
}

function versiones(): Map<number, number> {
  if (!globalThis.__capitanVersiones) globalThis.__capitanVersiones = new Map();
  return globalThis.__capitanVersiones;
}

function subirVersion(tenantId: number): number {
  const v = Math.max((versiones().get(tenantId) ?? 0) + 1, Date.now());
  versiones().set(tenantId, v);
  return v;
}

function versionDe(tenantId: number): number {
  const v = versiones().get(tenantId);
  if (v != null) return v;
  return subirVersion(tenantId);
}

function avisar(eventos: EventoBus[]) {
  const tocados = new Set<number>();
  for (const e of eventos) if (e.tipo === "agenda") tocados.add(e.tenantId);
  for (const id of tocados) subirVersion(id);
  for (const e of eventos) emitir(e);
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

export function cargarLocal(slug: string): { d: DB; fila: FilaLocal } {
  const d = db();
  const fila = localPorSlug(d, slug);
  if (!fila) throw new NoEncontrado(`No existe el local ${slug}`);
  return { d, fila };
}

function contextoAgenda(d: DB, fila: FilaLocal, ahora: number) {
  const desde = inicioDelDia(ahora, fila.zona_horaria);
  const reservas = reservasEntre(d, fila.id, desde, desde + 9 * DIA);
  const bloqueos = bloqueosEntre(d, fila.id, desde, desde + 9 * DIA);
  return { reservas, bloqueos, ocupados: ocupadosDe(reservas, bloqueos) };
}

export function urlApp(fila: FilaLocal, base = basePorDefecto()): string {
  return `${base}/p/${fila.slug}?k=${fila.token_privado}`;
}

/** Chat del peluquero en el simulador: su propio número. */
export function telefonoDueno(fila: FilaLocal): string {
  return fila.telefono_dueno;
}

// ---------------------------------------------------------------------------
// Cliente escribe o toca un botón
// ---------------------------------------------------------------------------

function aplicarEfectoCliente(
  d: DB,
  fila: FilaLocal,
  local: LocalCtx,
  clienteId: number,
  ef: Efecto,
  ahora: number,
  canal: SimulatorChannel,
  eventos: EventoBus[],
) {
  switch (ef.tipo) {
    case "crear_reserva": {
      const previas = d.prepare("SELECT COUNT(*) AS n FROM appointments WHERE tenant_id = ? AND origen = 'bot'").get(fila.id) as { n: number };
      const id = insertarCita(d, fila.id, {
        clientId: clienteId,
        nombre: ef.nombre,
        servicioId: ef.servicioId,
        inicio: ef.inicio,
        fin: ef.fin,
        origen: "bot",
        estado: "reservada",
        precioBs: ef.precioBs,
        creado: ahora,
      });
      registrarEvento(d, fila.id, "reserva_bot", { reservaId: id }, ahora);
      eventos.push({ tipo: "agenda", tenantId: fila.id, motivo: "reserva_nueva", reservaId: id, primera: previas.n === 0 });
      return;
    }
    case "mover_reserva":
      d.prepare("UPDATE appointments SET inicio = ?, fin = ?, estado = 'reservada', recordatorio = 0, actualizado = ? WHERE tenant_id = ? AND id = ?").run(
        ef.inicio,
        ef.fin,
        ahora,
        fila.id,
        ef.reservaId,
      );
      eventos.push({ tipo: "agenda", tenantId: fila.id, motivo: "cambio", reservaId: ef.reservaId });
      return;
    case "cancelar_reserva":
      cambiarEstado(d, fila.id, ef.reservaId, "cancelada", ahora);
      eventos.push({ tipo: "agenda", tenantId: fila.id, motivo: "cancelada", reservaId: ef.reservaId });
      return;
    case "confirmar_reserva":
      cambiarEstado(d, fila.id, ef.reservaId, "confirmada", ahora);
      eventos.push({ tipo: "agenda", tenantId: fila.id, motivo: "estado", reservaId: ef.reservaId });
      return;
    case "avisar_dueno":
      enviar(canal, telefonoDueno(fila), { tipo: "texto", texto: ef.texto });
      return;
    case "evento":
      registrarEvento(d, fila.id, ef.nombre, {}, ahora);
      return;
  }
  void local;
}

export function procesarCliente(slug: string, telefono: string, nombrePerfil: string, entrante: Entrante): EstadoChat {
  const { d, fila } = cargarLocal(slug);
  const local = localCtx(d, fila);
  let desdeId = 0;
  const correr = () =>
    d.transaction(() => {
      const ahora = ahoraDe(d, fila);
      const cliente = clienteCtx(d, fila.id, telefono, nombrePerfil, ahora);
      const agenda = contextoAgenda(d, fila, ahora);
      const estado = leerConversacion(d, fila.id, telefono);
      const res = responder(estado, entrante, { ahora, local, cliente, ocupados: agenda.ocupados });
      const canal = new SimulatorChannel(d, fila.id, ahora);
      const eventos: EventoBus[] = [];
      desdeId = guardarMensaje(d, fila.id, telefono, "in", entrante, ahora) - 1;
      for (const ef of res.efectos) aplicarEfectoCliente(d, fila, local, cliente.id, ef, ahora, canal, eventos);
      guardarConversacion(d, fila.id, telefono, res.estado, ahora);
      for (const s of res.salientes) enviar(canal, telefono, s);
      for (const t of canal.destinos) if (t !== telefono) eventos.push({ tipo: "mensaje", tenantId: fila.id, telefono: t });
      return eventos;
    })();
  let eventos: EventoBus[];
  try {
    eventos = correr();
  } catch (e) {
    // Dos clientes tocaron el mismo horario: el índice único frenó al segundo.
    // Se vuelve a correr con la agenda nueva y el motor le ofrece otros horarios.
    if (!esConflictoDeHorario(e)) throw e;
    eventos = correr();
  }
  avisar(eventos);
  return estadoChat(fila, telefono, desdeId);
}

export function estadoChat(fila: FilaLocal, telefono: string, desdeId = 0): EstadoChat {
  const d = db();
  const v = vertical(fila.rubro);
  return {
    local: {
      slug: fila.slug,
      nombre: fila.nombre,
      emoji: v.emoji,
      color: fila.color,
      nombreDueno: fila.nombre_dueno,
      demo: !!fila.es_demo,
      ejemplo: !!fila.es_ejemplo,
    },
    telefono,
    mensajes: mensajesDe(d, fila.id, telefono, desdeId),
    ahora: ahoraDe(d, fila),
    real: Date.now(),
  };
}

// ---------------------------------------------------------------------------
// El peluquero escribe por WhatsApp (?rol=dueno)
// ---------------------------------------------------------------------------

function aplicarEfectoDueno(d: DB, fila: FilaLocal, ef: EfectoDueno, ahora: number, eventos: EventoBus[]) {
  switch (ef.tipo) {
    case "bloquear":
      d.prepare("INSERT INTO blocks (tenant_id, inicio, fin, motivo) VALUES (?, ?, ?, ?)").run(fila.id, ef.inicio, ef.fin, ef.motivo);
      eventos.push({ tipo: "agenda", tenantId: fila.id, motivo: "bloqueo" });
      return;
    case "anotar_reserva": {
      const id = insertarCita(d, fila.id, {
        nombre: ef.nombre,
        servicioId: ef.servicioId,
        inicio: ef.inicio,
        fin: ef.fin,
        origen: "peluquero",
        estado: "reservada",
        precioBs: ef.precioBs,
        creado: ahora,
      });
      eventos.push({ tipo: "agenda", tenantId: fila.id, motivo: "cambio", reservaId: id });
      return;
    }
    case "marcar_llego":
      for (const id of ef.reservaIds) cambiarEstado(d, fila.id, id, "llego", ahora);
      if (ef.reservaIds.length) registrarEvento(d, fila.id, "llego", { ids: ef.reservaIds, via: "chat" }, ahora);
      eventos.push({ tipo: "agenda", tenantId: fila.id, motivo: "estado" });
      return;
    case "evento":
      registrarEvento(d, fila.id, ef.nombre, {}, ahora);
      return;
  }
}

export function procesarDueno(slug: string, entrante: Entrante): EstadoChat {
  const { d, fila } = cargarLocal(slug);
  const local = localCtx(d, fila);
  const tel = telefonoDueno(fila);
  let desdeId = 0;
  const eventos = d.transaction(() => {
    const ahora = ahoraDe(d, fila);
    const agenda = contextoAgenda(d, fila, ahora);
    const res = responderDueno(entrante, { ahora, local, reservas: agenda.reservas, bloqueos: agenda.bloqueos, urlApp: urlApp(fila) });
    const canal = new SimulatorChannel(d, fila.id, ahora);
    const eventos: EventoBus[] = [];
    desdeId = guardarMensaje(d, fila.id, tel, "in", entrante, ahora) - 1;
    for (const ef of res.efectos) aplicarEfectoDueno(d, fila, ef, ahora, eventos);
    for (const s of res.salientes) enviar(canal, tel, s);
    return eventos;
  })();
  avisar(eventos);
  return estadoChat(fila, tel, desdeId);
}

// ---------------------------------------------------------------------------
// Mensajes que salen solos (recordatorio, buen día, cierre)
// ---------------------------------------------------------------------------

/** Manda el recordatorio de una reserva y la marca para no repetirlo. */
export function mandarRecordatorio(fila: FilaLocal, r: Reserva) {
  const d = db();
  if (!r.telefono) return false;
  const local = localCtx(d, fila);
  d.transaction(() => {
    const ahora = ahoraDe(d, fila);
    const canal = new SimulatorChannel(d, fila.id, ahora);
    enviar(canal, r.telefono!, recordatorio(r, local));
    d.prepare("UPDATE appointments SET recordatorio = 1 WHERE id = ?").run(r.id);
    registrarEvento(d, fila.id, "recordatorio", { reservaId: r.id }, ahora);
  })();
  avisar([{ tipo: "mensaje", tenantId: fila.id, telefono: r.telefono }]);
  return true;
}

function mandarAlDueno(fila: FilaLocal, armar: (local: LocalCtx, reservas: Reserva[], ahora: number) => Saliente[], tipo: string) {
  const d = db();
  const local = localCtx(d, fila);
  const tel = telefonoDueno(fila);
  d.transaction(() => {
    const ahora = ahoraDe(d, fila);
    const desde = inicioDelDia(ahora, fila.zona_horaria);
    const reservas = reservasEntre(d, fila.id, desde, desde + DIA);
    const canal = new SimulatorChannel(d, fila.id, ahora);
    for (const s of armar(local, reservas, ahora)) enviar(canal, tel, s);
    registrarEvento(d, fila.id, tipo, {}, ahora);
  })();
  avisar([{ tipo: "mensaje", tenantId: fila.id, telefono: tel }]);
}

export function mandarBuenDia(fila: FilaLocal) {
  mandarAlDueno(fila, (local, reservas, ahora) => [buenDia(local, reservas, ahora)], "buen_dia");
}

export function mandarCierre(fila: FilaLocal) {
  mandarAlDueno(fila, (local, reservas, ahora) => cierreDelDia(local, reservas, ahora), "cierre");
}

// ---------------------------------------------------------------------------
// App del peluquero
// ---------------------------------------------------------------------------

export function localVista(d: DB, fila: FilaLocal): LocalVista {
  const c = localCtx(d, fila);
  return {
    slug: fila.slug,
    nombre: fila.nombre,
    rubro: fila.rubro,
    emoji: c.emoji,
    color: fila.color,
    unidad: c.unidad,
    unidades: c.unidades,
    nombreDueno: fila.nombre_dueno,
    telefonoDueno: fila.telefono_dueno,
    zona: fila.zona_horaria,
    horario: c.horario,
    duracionMin: fila.duracion_min,
    servicios: c.servicios,
    ejemplo: !!fila.es_ejemplo,
    demo: !!fila.es_demo,
  };
}

export function estadoApp(fila: FilaLocal, base?: string): EstadoApp {
  const d = db();
  const ahora = ahoraDe(d, fila);
  const zona = fila.zona_horaria;
  const desdeHoy = inicioDelDia(ahora, zona);
  const vista = localVista(d, fila);
  // Para "Mi plata": unas 10 semanas hacia atrás.
  const historial = reservasEntre(d, fila.id, desdeHoy - 70 * DIA, desdeHoy + DIA);
  const nombres = new Map<number, string>();
  for (const s of d.prepare("SELECT id, nombre FROM services WHERE tenant_id = ?").all(fila.id) as { id: number; nombre: string }[]) {
    nombres.set(s.id, s.nombre);
  }
  const plata = calcularPlata(historial, ahora, zona, vista.unidades, vista.unidad, (id) => (id != null ? nombres.get(id) ?? "" : ""));
  const primera = d.prepare("SELECT id FROM appointments WHERE tenant_id = ? AND origen = 'bot' ORDER BY creado, id LIMIT 1").get(fila.id) as
    | { id: number }
    | undefined;
  return {
    epoca: `${fila.id}:${fila.creado}`,
    version: versionDe(fila.id),
    ahora,
    real: Date.now(),
    local: vista,
    reservas: historial.filter((r) => r.inicio >= desdeHoy && r.inicio < desdeHoy + DIA),
    bloqueos: bloqueosEntre(d, fila.id, desdeHoy, desdeHoy + DIA),
    plata,
    primeraBotId: primera?.id ?? null,
    urlQr: `${base ?? basePorDefecto()}/qr/${fila.slug}`,
  };
}

function aplicarAccion(d: DB, fila: FilaLocal, a: AccionApp, ahora: number, eventos: EventoBus[]): { id?: number; error?: string } {
  const local = localCtx(d, fila);
  const t = fila.id;
  const evento = (motivo: Extract<EventoBus, { tipo: "agenda" }>["motivo"], reservaId?: number) =>
    eventos.push({ tipo: "agenda", tenantId: t, motivo, reservaId });
  switch (a.tipo) {
    case "llego":
    case "no_vino":
    case "cancelar": {
      const r = reservaPorId(d, t, a.id);
      if (!r) return { error: "No existe esa reserva." };
      const nuevo = a.tipo === "llego" ? "llego" : a.tipo === "no_vino" ? "no_vino" : "cancelada";
      cambiarEstado(d, t, a.id, nuevo, ahora);
      if (a.tipo === "llego") {
        d.prepare("UPDATE clients SET ultima_visita = ? WHERE id = (SELECT client_id FROM appointments WHERE id = ?)").run(r.inicio, a.id);
      }
      registrarEvento(d, t, a.tipo, { reservaId: a.id }, ahora);
      evento("estado", a.id);
      return {};
    }
    case "restaurar": {
      const r = reservaPorId(d, t, a.id);
      if (!r) return { error: "No existe esa reserva." };
      cambiarEstado(d, t, a.id, a.estado, ahora);
      registrarEvento(d, t, "deshacer", { reservaId: a.id }, ahora);
      evento("estado", a.id);
      return {};
    }
    case "sin_reserva": {
      const s = local.servicios.find((x) => x.id === a.servicioId);
      if (!s) return { error: "No existe ese servicio." };
      const id = insertarCita(d, t, {
        servicioId: s.id,
        inicio: ahora,
        fin: ahora + local.duracionMin * MINUTO,
        origen: "sin_reserva",
        estado: "llego",
        precioBs: s.precioBs,
        creado: ahora,
      });
      registrarEvento(d, t, "sin_reserva", { reservaId: id }, ahora);
      evento("estado", id);
      return { id };
    }
    case "borrar": {
      const r = reservaPorId(d, t, a.id);
      if (!r) return {};
      // Solo se borra lo que el peluquero creó y deshizo enseguida.
      if (r.origen === "bot") cambiarEstado(d, t, a.id, "cancelada", ahora);
      else d.prepare("DELETE FROM appointments WHERE tenant_id = ? AND id = ?").run(t, a.id);
      registrarEvento(d, t, "deshacer", { reservaId: a.id }, ahora);
      evento("estado", a.id);
      return {};
    }
    case "anotar": {
      const s = local.servicios.find((x) => x.id === a.servicioId);
      if (!s) return { error: "No existe ese servicio." };
      const fin = a.inicio + local.duracionMin * MINUTO;
      const desde = inicioDelDia(ahora, fila.zona_horaria);
      const ocupados = ocupadosDe(reservasEntre(d, t, desde, desde + 9 * DIA), bloqueosEntre(d, t, desde, desde + 9 * DIA));
      if (!esTurno(a.inicio, local) || !estaLibre(a.inicio, local, ocupados)) return { error: "Ese horario ya está ocupado." };
      const nombre = a.nombre.trim().slice(0, 40) || "Cliente";
      const id = insertarCita(d, t, { nombre, servicioId: s.id, inicio: a.inicio, fin, origen: "peluquero", estado: "reservada", precioBs: s.precioBs, creado: ahora });
      registrarEvento(d, t, "anotar", { reservaId: id }, ahora);
      evento("cambio", id);
      return { id };
    }
    case "bloquear": {
      const info = d.prepare("INSERT INTO blocks (tenant_id, inicio, fin, motivo) VALUES (?, ?, ?, 'Ocupado')").run(t, a.inicio, a.fin);
      registrarEvento(d, t, "bloquear", {}, ahora);
      evento("bloqueo");
      return { id: Number(info.lastInsertRowid) };
    }
    case "desbloquear":
      d.prepare("DELETE FROM blocks WHERE tenant_id = ? AND id = ?").run(t, a.id);
      evento("bloqueo");
      return {};
    case "precio": {
      const precio = Math.round(a.precioBs);
      if (!(precio > 0 && precio < 100000)) return { error: "Precio no válido." };
      const s = d.prepare("SELECT nombre, nombre_corto FROM services WHERE tenant_id = ? AND id = ?").get(t, a.servicioId) as
        | { nombre: string; nombre_corto: string }
        | undefined;
      if (!s) return { error: "No existe ese servicio." };
      // El botón "{nombre corto} Bs {precio}" nunca pasa de 20 caracteres.
      const corto = botonServicioCabe(s.nombre_corto, precio) ? s.nombre_corto : sugerirNombreCorto(s.nombre, precio);
      d.prepare("UPDATE services SET precio_bs = ?, nombre_corto = ? WHERE tenant_id = ? AND id = ?").run(precio, corto, t, a.servicioId);
      registrarEvento(d, t, "precio", { servicioId: a.servicioId, precio }, ahora);
      evento("precio");
      return {};
    }
  }
}

/** Aplica una acción de la app. `cid` evita aplicarla dos veces si se reintenta (sin señal). */
export function accionApp(fila: FilaLocal, a: AccionApp, cid: string | null, base?: string): RespuestaAccion {
  const d = db();
  const eventos: EventoBus[] = [];
  let r: { id?: number; error?: string } = {};
  try {
    r = d.transaction(() => {
      if (cid) {
        const previa = d.prepare("SELECT resultado FROM acciones_hechas WHERE cid = ?").get(cid) as { resultado: string } | undefined;
        if (previa) return JSON.parse(previa.resultado) as { id?: number; error?: string };
      }
      const ahora = ahoraDe(d, fila);
      const res = aplicarAccion(d, fila, a, ahora, eventos);
      if (res.error) throw new ErrorDeAccion(res.error);
      if (cid) d.prepare("INSERT INTO acciones_hechas (cid, resultado, creado) VALUES (?, ?, ?)").run(cid, JSON.stringify(res), Date.now());
      return res;
    })();
  } catch (e) {
    if (e instanceof ErrorDeAccion) return { ok: false, error: e.message, estado: estadoApp(fila, base) };
    if (esConflictoDeHorario(e)) return { ok: false, error: "Ese horario ya está ocupado.", estado: estadoApp(fila, base) };
    throw e;
  }
  avisar(eventos);
  return { ok: true, id: r.id, estado: estadoApp(fila, base) };
}

class ErrorDeAccion extends Error {}

// ---------------------------------------------------------------------------
// Demo
// ---------------------------------------------------------------------------

export function reiniciarTodo() {
  const d = db();
  reiniciarDemo(d, Date.now());
  d.prepare("DELETE FROM acciones_hechas").run();
  versiones().clear();
  emitir({ tipo: "reinicio", tenantId: null });
}

/** Reserva pendiente más próxima con teléfono (para mandarle el recordatorio a mano en el demo). */
export function proximaConTelefono(fila: FilaLocal): Reserva | null {
  const d = db();
  const ahora = ahoraDe(d, fila);
  const desde = inicioDelDia(ahora, fila.zona_horaria);
  const candidatas = reservasEntre(d, fila.id, desde, desde + 2 * DIA).filter((r) => ACTIVAS.has(r.estado) && r.telefono && r.inicio > ahora);
  // Primero las de clientes del simulador que reservaron por el bot.
  return candidatas.find((r) => r.origen === "bot") ?? candidatas[0] ?? null;
}

export { asegurarCliente };

// ---------------------------------------------------------------------------
// Alta de locales (/alta)
// ---------------------------------------------------------------------------

/** Crea el local con sus 5 datos. El formulario ya viene validado. */
export function crearLocal(f: FormAlta): FilaLocal {
  const d = db();
  const ahora = Date.now();
  return d.transaction(() => {
    const fila = insertarLocal(
      d,
      {
        nombre: f.nombre.trim().replace(/\s+/g, " "),
        rubro: f.rubro,
        telefonoDueno: `+591 ${soloDigitos(f.telefono)}`,
        nombreDueno: f.nombreDueno.trim().replace(/\s+/g, " "),
        horario: horarioDe(f),
        duracionMin: f.duracionMin,
        servicios: serviciosDelForm(f).map((s) => ({ nombre: s.nombre, nombreCorto: s.nombreCorto, precioBs: s.precioBs })),
        color: f.color,
      },
      ahora,
    );
    registrarEvento(d, fila.id, "alta", {}, ahora);
    return fila;
  })();
}

/** El peluquero abrió su app: cuenta como uso para /betas (como mucho uno cada 10 minutos). */
export function registrarUso(fila: FilaLocal) {
  const d = db();
  const ahora = ahoraDe(d, fila);
  const ultimo = (d.prepare("SELECT MAX(creado) AS t FROM events WHERE tenant_id = ? AND tipo = 'uso_dueno'").get(fila.id) as { t: number | null }).t;
  if (ultimo != null && ahora >= ultimo && ahora - ultimo < 10 * MINUTO) return;
  registrarEvento(d, fila.id, "uso_dueno", { via: "app" }, ahora);
}
