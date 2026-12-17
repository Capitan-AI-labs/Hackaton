// Datos de ejemplo (sección 6.9). Todo inventado y marcado como ejemplo.
// Determinístico: el mismo demo cada vez que se reinicia.

import { CLIENTES_SIMULADOR, SLUG_DEMO, TOKEN_DEMO } from "@/compartido/demo";
import {
  claveDia,
  DIA,
  diaSemanaDeClave,
  DIAS_CLAVE,
  HORA,
  MINUTO,
  msDeClaveYHora,
  sumarDias,
  ZONA_POR_DEFECTO,
} from "@/engine/tiempo";
import type { Horario, Rubro } from "@/engine/tipos";
import { vertical } from "@/engine/verticales";
import { estaVacia, type DB } from "./db";
import { HORARIO_TIPICO, insertarLocal, type FilaLocal } from "./locales";
import { ahoraDe, HORA_DEMO, reiniciarReloj } from "./reloj";

const Z = ZONA_POR_DEFECTO;

function generador(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Azar = ReturnType<typeof generador>;
const entre = (r: Azar, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const elegir = <T,>(r: Azar, xs: T[]): T => xs[Math.floor(r() * xs.length)];

const NOMBRES = [
  "Carlos", "Jorge", "Pablo", "Ramiro", "Diego", "Fernando", "Óscar", "Mauricio", "Sergio", "Raúl",
  "Gustavo", "Hugo", "Iván", "Javier", "Kevin", "Limbert", "Miguel", "Nelson", "Omar", "Pedro",
  "René", "Álvaro", "Bruno", "Cristian", "Daniel", "Edson", "Franz", "Gabriel", "Henry", "Joel",
];

// ---------------------------------------------------------------------------
// Inserción de reservas
// ---------------------------------------------------------------------------

interface NuevaReserva {
  inicio: number;
  servicioId: number;
  precio: number;
  duracion: number;
  origen: "bot" | "peluquero" | "sin_reserva";
  estado: "reservada" | "confirmada" | "llego" | "no_vino" | "cancelada";
  nombre: string | null;
  clienteId?: number | null;
  creado?: number;
}

function insertarReserva(d: DB, tenantId: number, r: NuevaReserva) {
  const creado = r.creado ?? r.inicio - (r.origen === "sin_reserva" ? 0 : 3 * HORA);
  d.prepare(
    `INSERT INTO appointments (tenant_id, client_id, nombre_cliente, service_id, inicio, fin, origen, estado, precio_bs,
      recordatorio, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    tenantId,
    r.clienteId ?? null,
    r.nombre,
    r.servicioId,
    r.inicio,
    r.inicio + r.duracion * MINUTO,
    r.origen,
    r.estado,
    r.precio,
    r.estado === "reservada" ? 0 : 1,
    creado,
    r.estado === "llego" || r.estado === "no_vino" ? r.inicio + 25 * MINUTO : creado,
  );
}

function evento(d: DB, tenantId: number, tipo: string, creado: number, datos: object = {}) {
  d.prepare("INSERT INTO events (tenant_id, tipo, datos_json, creado) VALUES (?, ?, ?, ?)").run(
    tenantId,
    tipo,
    JSON.stringify(datos),
    creado,
  );
}

interface ServicioFila {
  id: number;
  nombre: string;
  precio_bs: number;
  duracion_min: number;
}

function serviciosDe(d: DB, tenantId: number): ServicioFila[] {
  return d.prepare("SELECT id, nombre, precio_bs, duracion_min FROM services WHERE tenant_id = ? ORDER BY orden").all(tenantId) as ServicioFila[];
}

// ---------------------------------------------------------------------------
// Composición de un día: n atenciones que suman exactamente "total"
// ---------------------------------------------------------------------------

/** Precios de peluquería: 10, 20 o 30. Devuelve una lista de n precios que suman total. */
function componer(r: Azar, total: number, n: number): number[] {
  if (n <= 0) return [];
  const k = (total - 20 * n) / 10; // (#30) - (#10)
  for (let intento = 0; intento < 6; intento++) {
    const a = intento === 0 ? entre(r, 0, 1) : intento - 1;
    const x = k >= 0 ? k + a : a;
    const y = k >= 0 ? a : -k + a;
    if (x >= 0 && y >= 0 && x + y <= n) {
      const precios = [...Array(x).fill(30), ...Array(y).fill(10), ...Array(n - x - y).fill(20)];
      return precios.sort(() => r() - 0.5);
    }
  }
  // Respaldo: todo a 20 y ajustar el último.
  const precios = Array(n).fill(20);
  precios[n - 1] += total - 20 * n;
  return precios;
}

// Sin las 15:00: así todo lo de la mañana cae antes de las 15:20 del demo.
const HORAS_MANANA = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30", "14:00", "14:30"];
const HORAS_TARDE = ["15:30", "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30"];

interface MetaDia {
  monto: number;
  cortes: number;
  noVino: number;
  sinReserva: number;
}

/**
 * Genera las atenciones de un día pasado. El 48% de la plata cae antes de las
 * 15:20 (la hora del demo), para que la comparación "a esta altura" sea creíble.
 */
function sembrarDiaPasado(d: DB, tenantId: number, servicios: ServicioFila[], clave: string, meta: MetaDia, r: Azar) {
  const porPrecio = (p: number) => servicios.find((s) => s.precio_bs === p) ?? servicios[0];
  const montoAntes = Math.round((meta.monto * 0.48) / 10) * 10;
  let nAntes = Math.round(montoAntes / 20);
  nAntes = Math.max(Math.ceil(montoAntes / 30), Math.min(Math.floor(montoAntes / 10), nAntes));
  let nDespues = meta.cortes - nAntes;
  const montoDespues = meta.monto - montoAntes;
  while (nDespues > 0 && montoDespues > 30 * nDespues) {
    nDespues++;
    nAntes--;
  }
  while (nDespues > 0 && montoDespues < 10 * nDespues) {
    nDespues--;
    nAntes++;
  }
  const grupos: [number[], string[]][] = [
    [componer(r, montoAntes, nAntes), HORAS_MANANA],
    [componer(r, montoDespues, nDespues), HORAS_TARDE],
  ];
  let sinReservaRestantes = meta.sinReserva;
  let noVinoRestantes = meta.noVino;
  const usados = new Set<string>();
  for (const [precios, horas] of grupos) {
    const libres = horas.filter((h) => !usados.has(h)).sort(() => r() - 0.5);
    for (const precio of precios) {
      const s = porPrecio(precio);
      const esSinReserva = sinReservaRestantes > 0 && r() < 0.5;
      if (esSinReserva || libres.length === 0) {
        sinReservaRestantes = Math.max(0, sinReservaRestantes - 1);
        const base = elegir(r, horas);
        const inicio = msDeClaveYHora(clave, base, Z) + entre(r, 3, 25) * MINUTO;
        insertarReserva(d, tenantId, { inicio, servicioId: s.id, precio, duracion: s.duracion_min, origen: "sin_reserva", estado: "llego", nombre: null });
        continue;
      }
      const h = libres.pop()!;
      usados.add(h);
      insertarReserva(d, tenantId, {
        inicio: msDeClaveYHora(clave, h, Z),
        servicioId: s.id,
        precio,
        duracion: s.duracion_min,
        origen: r() < 0.65 ? "bot" : "peluquero",
        estado: "llego",
        nombre: elegir(r, NOMBRES),
      });
    }
    // Los sin reserva que falten se agregan al final del grupo de la tarde.
  }
  while (sinReservaRestantes > 0) {
    sinReservaRestantes--;
    // Convertimos una atención reservada existente en "sin reserva" para no alterar la plata.
    const fila = d
      .prepare(
        "SELECT id FROM appointments WHERE tenant_id = ? AND inicio >= ? AND inicio < ? AND estado = 'llego' AND origen <> 'sin_reserva' ORDER BY inicio DESC LIMIT 1",
      )
      .get(tenantId, msDeClaveYHora(clave, "00:00", Z), msDeClaveYHora(clave, "23:59", Z)) as { id: number } | undefined;
    if (!fila) break;
    d.prepare("UPDATE appointments SET origen = 'sin_reserva', nombre_cliente = NULL, inicio = inicio + ? * 60000 WHERE id = ?").run(entre(r, 3, 20), fila.id);
  }
  const libresNoVino = [...HORAS_MANANA, ...HORAS_TARDE].filter((h) => !usados.has(h));
  while (noVinoRestantes > 0 && libresNoVino.length) {
    noVinoRestantes--;
    const h = libresNoVino.splice(entre(r, 0, libresNoVino.length - 1), 1)[0];
    const s = servicios[0];
    insertarReserva(d, tenantId, {
      inicio: msDeClaveYHora(clave, h, Z),
      servicioId: s.id,
      precio: s.precio_bs,
      duracion: s.duracion_min,
      origen: "bot",
      estado: "no_vino",
      nombre: elegir(r, NOMBRES),
    });
  }
  // El peluquero usó la app ese día.
  evento(d, tenantId, "uso_dueno", msDeClaveYHora(clave, "19:40", Z));
}

// ---------------------------------------------------------------------------
// Barbería Juan (el local del demo)
// ---------------------------------------------------------------------------

// [monto, cortes, no vino, sin reserva] por día de la semana (1 = lunes … 6 = sábado).
const SEMANA_ACTUAL: Record<number, MetaDia> = {
  1: { monto: 170, cortes: 9, noVino: 0, sinReserva: 2 },
  2: { monto: 80, cortes: 4, noVino: 1, sinReserva: 0 },
  3: { monto: 200, cortes: 10, noVino: 0, sinReserva: 1 },
  4: { monto: 230, cortes: 11, noVino: 1, sinReserva: 1 },
  5: { monto: 250, cortes: 12, noVino: 0, sinReserva: 3 },
  6: { monto: 300, cortes: 15, noVino: 1, sinReserva: 4 },
};
const SEMANA_PASADA: Record<number, MetaDia> = {
  1: { monto: 160, cortes: 8, noVino: 0, sinReserva: 2 },
  2: { monto: 70, cortes: 4, noVino: 1, sinReserva: 1 },
  3: { monto: 180, cortes: 9, noVino: 0, sinReserva: 2 },
  4: { monto: 210, cortes: 10, noVino: 0, sinReserva: 2 },
  5: { monto: 230, cortes: 11, noVino: 1, sinReserva: 3 },
  6: { monto: 290, cortes: 14, noVino: 1, sinReserva: 4 },
};
const SEMANA_TIPICA: Record<number, MetaDia> = {
  1: { monto: 150, cortes: 8, noVino: 0, sinReserva: 2 },
  2: { monto: 90, cortes: 5, noVino: 1, sinReserva: 1 },
  3: { monto: 190, cortes: 9, noVino: 0, sinReserva: 2 },
  4: { monto: 200, cortes: 10, noVino: 1, sinReserva: 2 },
  5: { monto: 240, cortes: 12, noVino: 0, sinReserva: 3 },
  6: { monto: 300, cortes: 15, noVino: 1, sinReserva: 4 },
};

function metaHistorica(semanasAtras: number, diaSemana: number, r: Azar): MetaDia {
  if (semanasAtras === 0) return SEMANA_ACTUAL[diaSemana];
  if (semanasAtras === 1) return SEMANA_PASADA[diaSemana];
  const base = SEMANA_TIPICA[diaSemana];
  if (semanasAtras === 2) return base;
  const factor = 0.85 + r() * 0.25;
  const monto = Math.max(40, Math.round((base.monto * factor) / 10) * 10);
  return { monto, cortes: Math.max(2, Math.round(monto / 20)), noVino: entre(r, 0, 1), sinReserva: entre(r, 1, 3) };
}

export function sembrarDemo(d: DB, realAhora: number): FilaLocal {
  const r = generador(20261218);
  const horario: Horario = { ...HORARIO_TIPICO };
  const reloj = reiniciarReloj(d, realAhora, horario, Z);
  const hoy = claveDia(reloj.base, Z);
  const local = insertarLocal(
    d,
    {
      slug: SLUG_DEMO,
      nombre: "Barbería Juan",
      rubro: "peluqueria",
      telefonoDueno: "+591 70000001",
      nombreDueno: "Juan",
      horario,
      duracionMin: 30,
      servicios: [
        { nombre: "Corte", nombreCorto: "Corte", precioBs: 20 },
        { nombre: "Corte y barba", nombreCorto: "Corte+barba", precioBs: 30 },
        { nombre: "Barba", nombreCorto: "Barba", precioBs: 10 },
      ],
      color: "#E11D48",
      token: TOKEN_DEMO,
      esDemo: true,
      esEjemplo: true,
    },
    reloj.base - 70 * DIA,
  );
  const servicios = serviciosDe(d, local.id);
  const [corte, corteBarba, barba] = servicios;

  // Clientes ficticios del simulador (+ Dani, que reservó por teléfono).
  const insCliente = d.prepare("INSERT INTO clients (tenant_id, telefono, nombre, ultima_visita) VALUES (?, ?, ?, ?)");
  const ids: Record<string, number> = {};
  for (const c of [...CLIENTES_SIMULADOR, { telefono: "+591 70000104", nombre: "Dani" }]) {
    ids[c.nombre] = Number(insCliente.run(local.id, c.telefono, c.nombre, null).lastInsertRowid);
  }

  // Historial: 9 semanas hacia atrás.
  const lunesHoy = sumarDias(hoy, -((diaSemanaDeClave(hoy) + 6) % 7));
  for (let i = 63; i >= 1; i--) {
    const clave = sumarDias(hoy, -i);
    const ds = diaSemanaDeClave(clave);
    if (!horario[DIAS_CLAVE[ds]]) continue;
    const semanasAtras = Math.round((Date.parse(lunesHoy) - Date.parse(sumarDias(clave, -((ds + 6) % 7)))) / (7 * DIA));
    sembrarDiaPasado(d, local.id, servicios, clave, metaHistorica(semanasAtras, ds, r), r);
  }

  // Luis ya vino antes; su "lo de siempre" es Corte. Marco suele hacerse corte y barba.
  // Se le asigna una atención ya existente del historial, para no alterar la plata.
  const asignar = (quien: string, diasAtras: number, s: ServicioFila) => {
    for (const delta of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      const clave = sumarDias(hoy, -(diasAtras + delta));
      const fila = d
        .prepare(
          "SELECT id, inicio FROM appointments WHERE tenant_id = ? AND service_id = ? AND estado = 'llego' AND origen <> 'sin_reserva' AND inicio >= ? AND inicio < ? ORDER BY inicio DESC LIMIT 1",
        )
        .get(local.id, s.id, msDeClaveYHora(clave, "00:00", Z), msDeClaveYHora(clave, "23:59", Z)) as { id: number; inicio: number } | undefined;
      if (fila) {
        d.prepare("UPDATE appointments SET nombre_cliente = ?, client_id = ?, origen = 'bot' WHERE id = ?").run(quien, ids[quien], fila.id);
        d.prepare("UPDATE clients SET ultima_visita = MAX(COALESCE(ultima_visita, 0), ?) WHERE id = ?").run(fila.inicio, ids[quien]);
        return;
      }
    }
  };
  asignar("Luis", 24, corte);
  asignar("Luis", 10, corte);
  asignar("Marco", 15, corteBarba);

  // Hoy: 7 atendidos que suman Bs 140, 1 no vino, 2 pendientes, 16:30 bloqueado.
  const hoyLista: { h: string; nombre: string | null; s: ServicioFila; origen: NuevaReserva["origen"]; estado: NuevaReserva["estado"]; cliente?: string; creado?: string }[] = [
    { h: "09:00", nombre: "Carlos", s: corte, origen: "bot", estado: "llego" },
    { h: "09:30", nombre: "Jorge", s: corte, origen: "peluquero", estado: "llego" },
    { h: "10:30", nombre: "Pablo", s: corteBarba, origen: "bot", estado: "llego" },
    { h: "10:47", nombre: null, s: barba, origen: "sin_reserva", estado: "llego" },
    { h: "12:00", nombre: "Ramiro", s: corte, origen: "bot", estado: "llego" },
    { h: "13:00", nombre: "Fernando", s: corte, origen: "bot", estado: "no_vino" },
    { h: "14:00", nombre: "Diego", s: corte, origen: "bot", estado: "llego" },
    { h: "14:38", nombre: null, s: corte, origen: "sin_reserva", estado: "llego" },
    { h: "17:00", nombre: "Marco", s: corteBarba, origen: "bot", estado: "reservada", cliente: "Marco", creado: "08:12" },
    { h: "18:30", nombre: "Dani", s: corte, origen: "peluquero", estado: "reservada", cliente: "Dani", creado: "11:05" },
  ];
  for (const x of hoyLista) {
    insertarReserva(d, local.id, {
      inicio: msDeClaveYHora(hoy, x.h, Z),
      servicioId: x.s.id,
      precio: x.s.precio_bs,
      duracion: x.s.duracion_min,
      origen: x.origen,
      estado: x.estado,
      nombre: x.nombre,
      clienteId: x.cliente ? ids[x.cliente] : null,
      creado: x.creado ? msDeClaveYHora(hoy, x.creado, Z) : undefined,
    });
  }
  d.prepare("INSERT INTO blocks (tenant_id, inicio, fin, motivo) VALUES (?, ?, ?, ?)").run(
    local.id,
    msDeClaveYHora(hoy, "16:30", Z),
    msDeClaveYHora(hoy, "17:00", Z),
    "Ocupado",
  );
  evento(d, local.id, "uso_dueno", msDeClaveYHora(hoy, "14:38", Z));
  evento(d, local.id, "no_entendido", msDeClaveYHora(sumarDias(hoy, -2), "11:12", Z));
  void HORA_DEMO;
  return local;
}

// ---------------------------------------------------------------------------
// Locales de betas (para /betas). Usan el reloj del demo.
// ---------------------------------------------------------------------------

interface Beta {
  nombre: string;
  rubro: Rubro;
  dueno: string;
  /** Hace cuántos días usó la app por última vez. */
  ultimoUso: number;
  botPorDia: number;
  tocaLlego: boolean;
  noEntendidos: number;
}

const BETAS: Beta[] = [
  { nombre: "Barbería El Prado", rubro: "peluqueria", dueno: "Wilson", ultimoUso: 0, botPorDia: 4, tocaLlego: true, noEntendidos: 1 },
  { nombre: "Salón Rosita", rubro: "peluqueria", dueno: "Rosa", ultimoUso: 0, botPorDia: 3, tocaLlego: true, noEntendidos: 0 },
  { nombre: "Uñas Bella", rubro: "unas", dueno: "Bella", ultimoUso: 0, botPorDia: 2, tocaLlego: true, noEntendidos: 2 },
  { nombre: "Barbería Los Pinos", rubro: "peluqueria", dueno: "Freddy", ultimoUso: 4, botPorDia: 2, tocaLlego: true, noEntendidos: 1 },
  { nombre: "Estilo Mía", rubro: "peluqueria", dueno: "Mía", ultimoUso: 2, botPorDia: 2, tocaLlego: true, noEntendidos: 3 },
  { nombre: "Barbería Central", rubro: "peluqueria", dueno: "Edwin", ultimoUso: 3, botPorDia: 1, tocaLlego: true, noEntendidos: 1 },
  { nombre: "Nails Sofi", rubro: "unas", dueno: "Sofía", ultimoUso: 2, botPorDia: 1, tocaLlego: true, noEntendidos: 0 },
  { nombre: "Consultorio Dental Norte", rubro: "dentista", dueno: "Paola", ultimoUso: 5, botPorDia: 2, tocaLlego: false, noEntendidos: 4 },
  { nombre: "Peluquería Cristal", rubro: "peluqueria", dueno: "Cristina", ultimoUso: 9, botPorDia: 0.3, tocaLlego: true, noEntendidos: 0 },
];

export function sembrarBetas(d: DB, real: number) {
  const r = generador(777);
  // Los locales de ejemplo viven en el reloj del demo (la misma tarde de las 15:20).
  const realAhora = ahoraDe(d, { es_demo: 1 }, real);
  const hoy = claveDia(realAhora, Z);
  const medianoche = msDeClaveYHora(hoy, "00:00", Z);
  BETAS.forEach((b, i) => {
    const v = vertical(b.rubro);
    const local = insertarLocal(
      d,
      {
        nombre: b.nombre,
        rubro: b.rubro,
        telefonoDueno: `+591 7${String(1000001 + i * 137).padStart(7, "0")}`,
        nombreDueno: b.dueno,
        horario: { ...HORARIO_TIPICO },
        servicios: v.serviciosBase.map(([nombre, precioBs]) => ({ nombre, precioBs })),
        token: `beta${i + 1}`,
        esEjemplo: true,
      },
      realAhora - (30 + i * 3) * DIA,
    );
    const servicios = serviciosDe(d, local.id);
    const horas = [...HORAS_MANANA, ...HORAS_TARDE];
    for (let atras = 13; atras >= 0; atras--) {
      const clave = sumarDias(hoy, -atras);
      if (!HORARIO_TIPICO[DIAS_CLAVE[diaSemanaDeClave(clave)]]) continue;
      const activo = atras >= b.ultimoUso;
      const reservas = Math.max(0, Math.round(b.botPorDia * (0.6 + r() * 0.8) - (activo ? 0 : 1)));
      const libres = [...horas].sort(() => r() - 0.5);
      for (let k = 0; k < reservas && libres.length; k++) {
        const inicio = msDeClaveYHora(clave, libres.pop()!, Z);
        if (inicio > realAhora - HORA) continue;
        const s = elegir(r, servicios);
        insertarReserva(d, local.id, {
          inicio,
          servicioId: s.id,
          precio: s.precio_bs,
          duracion: s.duracion_min,
          origen: "bot",
          estado: activo && b.tocaLlego ? (r() < 0.9 ? "llego" : "no_vino") : "reservada",
          nombre: elegir(r, NOMBRES),
        });
      }
      if (activo && b.tocaLlego) {
        for (let k = 0; k < entre(r, 1, 3); k++) {
          const s = elegir(r, servicios);
          const inicio = msDeClaveYHora(clave, elegir(r, horas), Z) + entre(r, 5, 25) * MINUTO;
          if (inicio > realAhora - 10 * MINUTO) continue;
          insertarReserva(d, local.id, { inicio, servicioId: s.id, precio: s.precio_bs, duracion: s.duracion_min, origen: "sin_reserva", estado: "llego", nombre: null });
        }
      }
    }
    // Última vez que usó la app.
    let ultimo: number;
    if (b.ultimoUso === 0) {
      ultimo = Math.max(medianoche + 5 * MINUTO, realAhora - entre(r, 25, 200) * MINUTO);
    } else {
      ultimo = msDeClaveYHora(sumarDias(hoy, -b.ultimoUso), `${entre(r, 10, 19)}:${String(entre(r, 0, 59)).padStart(2, "0")}`, Z);
    }
    evento(d, local.id, "uso_dueno", ultimo);
    for (let k = 0; k < b.noEntendidos; k++) {
      evento(d, local.id, "no_entendido", realAhora - entre(r, 1, 6) * DIA - entre(r, 0, 600) * MINUTO);
    }
  });
}

// ---------------------------------------------------------------------------

const TABLAS = ["messages", "conversations", "events", "blocks", "appointments", "clients", "services", "tenants"];

/** Borra todo y vuelve a sembrar. Lo usa `npm run reiniciar` y el primer arranque. */
export function sembrarTodo(d: DB, realAhora: number) {
  d.transaction(() => {
    for (const t of TABLAS) d.prepare(`DELETE FROM ${t}`).run();
    d.prepare("DELETE FROM meta").run();
    d.prepare("DELETE FROM acciones_hechas").run();
    d.prepare("DELETE FROM sqlite_sequence").run();
    sembrarDemo(d, realAhora);
    sembrarBetas(d, realAhora);
  })();
}

/**
 * "Reiniciar demo": vuelve a sembrar el local del demo y los de ejemplo.
 * Los locales creados en /alta se conservan.
 */
export function reiniciarDemo(d: DB, realAhora: number) {
  d.transaction(() => {
    const ids = (d.prepare("SELECT id FROM tenants WHERE es_demo = 1 OR es_ejemplo = 1").all() as { id: number }[]).map((x) => x.id);
    for (const id of ids) {
      for (const t of ["messages", "conversations", "events", "blocks", "appointments", "clients", "services"]) {
        d.prepare(`DELETE FROM ${t} WHERE tenant_id = ?`).run(id);
      }
      d.prepare("DELETE FROM tenants WHERE id = ?").run(id);
    }
    sembrarDemo(d, realAhora);
    sembrarBetas(d, realAhora);
  })();
}

/** Primer arranque (o base borrada): siembra los datos de ejemplo. */
export function asegurarDatos(d: DB, realAhora = Date.now()): boolean {
  if (!estaVacia(d)) return false;
  sembrarTodo(d, realAhora);
  return true;
}
