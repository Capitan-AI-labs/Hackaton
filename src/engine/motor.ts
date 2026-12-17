// Motor de conversación del cliente.
// Función pura: (estado, entrante, contexto) → { estado, salientes, efectos }.
// No importa nada de Next, de la base ni del canal. "ahora" viene en el contexto.

import { bs, normalizar, primerNombre, tituloBotonServicio } from "./formato";
import { estaLibre, esTurno, libresCercanos, libresPorDia, primerosLibres, situacionHoy } from "./horarios";
import { buscarServicio, esCancelar, esNo, esSaludo, esSi, interpretarHora, pideContacto, pideOtra } from "./interpretar";
import { LIMITES, largo } from "./limites";
import { claveDia, cuandoEnFrase, deCuando, etiquetaDia, etiquetaHorario, hora, MINUTO, sumarDias, type ClaveDia } from "./tiempo";
import {
  ESTADO_INICIAL,
  type Boton,
  type Contexto,
  type Efecto,
  type Entrante,
  type EstadoConv,
  type Intervalo,
  type Resultado,
  type Saliente,
  type Servicio,
} from "./tipos";

// ---------------------------------------------------------------------------
// Textos
// ---------------------------------------------------------------------------

export function pista(ctx: Contexto): string {
  return `Si prefieres, escribe "${primerNombre(ctx.local.nombreDueno)}" y te paso su contacto.`;
}

function encabezadoLocal(ctx: Contexto): string {
  return `${ctx.local.nombre} ${ctx.local.emoji}`;
}

function nombreCliente(ctx: Contexto): string {
  return primerNombre(ctx.cliente.nombre) || "amigo";
}

/** "¿Mañana?" / "¿El lunes?" */
function preguntaDia(ms: number, ctx: Contexto): string {
  const e = etiquetaDia(ms, ctx.ahora, ctx.local.zona);
  return e === "Mañana" ? "¿Mañana?" : `¿El ${e.toLowerCase()}?`;
}

function fraseSituacion(ctx: Contexto, primerLibre: number): string | null {
  const s = situacionHoy(ctx.local, ctx.ocupados, ctx.ahora);
  const esHoy = etiquetaDia(primerLibre, ctx.ahora, ctx.local.zona) === "Hoy";
  if (s === "normal" || esHoy) return null;
  if (s === "cerrado_ya") return "Hoy ya cerramos.";
  if (s === "lleno") return "Hoy ya no quedan horarios.";
  return "Hoy no atendemos.";
}

function servicioPorId(ctx: Contexto, id: number | null): Servicio | null {
  if (id == null) return null;
  return ctx.local.servicios.find((s) => s.id === id) ?? null;
}

function finDe(ctx: Contexto, inicio: number): number {
  return inicio + ctx.local.duracionMin * MINUTO;
}

/** Ocupados sin contar la reserva propia del cliente (para cambiarla de hora). */
function ocupadosSinPropia(ctx: Contexto): Intervalo[] {
  const r = ctx.cliente.reserva;
  if (!r) return ctx.ocupados;
  let quitada = false;
  return ctx.ocupados.filter((o) => {
    if (!quitada && o.inicio === r.inicio && o.fin === r.fin) {
      quitada = true;
      return false;
    }
    return true;
  });
}

// ---------------------------------------------------------------------------
// Preguntas
// ---------------------------------------------------------------------------

interface Pregunta {
  saliente: Saliente;
  ofrecidos: number[];
  hayHorarios: boolean;
}

/** "¿Cuándo vienes?" con los dos primeros libres + [Otra hora]. */
function preguntarHora(
  ctx: Contexto,
  opciones: { encabezado?: string | null; cuerpo?: string | null; pista?: boolean; desde?: ClaveDia; cerca?: number; excluir?: number[] } = {},
): Pregunta {
  const { local, ocupados, ahora } = ctx;
  const libres = opciones.cerca
    ? libresCercanos(local, ocupados, ahora, opciones.cerca, 2)
    : primerosLibres(local, ocupados, ahora, 2, { desde: opciones.desde, excluir: opciones.excluir });
  if (libres.length === 0) {
    const partes = [opciones.encabezado, "Esta semana ya no quedan horarios libres.", pista(ctx)].filter(Boolean);
    return { saliente: { tipo: "texto", texto: partes.join("\n") }, ofrecidos: [], hayHorarios: false };
  }
  const total = libresPorDia(local, ocupados, ahora, { excluir: opciones.excluir }).reduce((a, d) => a + d.turnos.length, 0);
  const botones: Boton[] = libres.map((ms) => ({ id: `h:${ms}`, titulo: etiquetaHorario(ms, ahora, local.zona) }));
  if (total > libres.length) botones.push({ id: "otra_hora", titulo: "Otra hora" });
  let cuerpo = opciones.cuerpo ?? null;
  if (!cuerpo) {
    const situacion = fraseSituacion(ctx, libres[0]);
    cuerpo = situacion ? `${situacion} ${preguntaDia(libres[0], ctx)}` : "¿Cuándo vienes?";
  }
  const partes = [opciones.encabezado, cuerpo, opciones.pista ? pista(ctx) : null].filter(Boolean);
  return { saliente: { tipo: "botones", texto: partes.join("\n"), botones }, ofrecidos: libres, hayHorarios: true };
}

/** [Otra hora]: lista con los siguientes libres de hoy y mañana (máximo 10 filas). */
function listaHoras(ctx: Contexto, excluir: number[], pistaFinal = false): Pregunta {
  const dias = libresPorDia(ctx.local, ctx.ocupados, ctx.ahora, { excluir }).slice(0, 3);
  const cupo = LIMITES.filasPorLista;
  const elegidos: number[][] = dias.map(() => []);
  let usados = 0;
  // Primera pasada: hasta 5 de cada uno de los dos primeros días.
  for (let i = 0; i < Math.min(2, dias.length); i++) {
    const tomar = dias[i].turnos.slice(0, 5);
    elegidos[i].push(...tomar);
    usados += tomar.length;
  }
  // Segunda pasada: completar el cupo en orden.
  for (let i = 0; i < dias.length && usados < cupo; i++) {
    for (const t of dias[i].turnos) {
      if (usados >= cupo) break;
      if (!elegidos[i].includes(t)) {
        elegidos[i].push(t);
        usados++;
      }
    }
  }
  const secciones = dias
    .map((d, i) => ({
      titulo: etiquetaDia(d.turnos[0], ctx.ahora, ctx.local.zona),
      filas: elegidos[i].sort((a, b) => a - b).map((ms) => ({ id: `h:${ms}`, titulo: hora(ms, ctx.local.zona) })),
    }))
    .filter((s) => s.filas.length > 0);
  if (secciones.length === 0) {
    return {
      saliente: { tipo: "texto", texto: `No quedan más horarios libres por ahora.\n${pista(ctx)}` },
      ofrecidos: [],
      hayHorarios: false,
    };
  }
  const texto = ["Estos son los horarios libres 👇", pistaFinal ? pista(ctx) : null].filter(Boolean).join("\n");
  return {
    saliente: { tipo: "lista", texto, boton: "Ver horarios", secciones },
    ofrecidos: secciones.flatMap((s) => s.filas.map((f) => Number(f.id.slice(2)))),
    hayHorarios: true,
  };
}

function recortar(t: string, max: number): string {
  return largo(t) <= max ? t : Array.from(t).slice(0, max - 1).join("") + "…";
}

/** "¿Qué te hacemos?": botones si hay hasta 3 servicios; lista si hay más. */
function preguntarServicio(ctx: Contexto, opciones: { cuerpo?: string; pista?: boolean } = {}): Saliente {
  const servicios = [...ctx.local.servicios].sort((a, b) => a.orden - b.orden);
  const texto = [opciones.cuerpo ?? ctx.local.pregunta, opciones.pista ? pista(ctx) : null].filter(Boolean).join("\n");
  if (servicios.length <= LIMITES.botonesPorMensaje) {
    return {
      tipo: "botones",
      texto,
      botones: servicios.map((s) => ({ id: `s:${s.id}`, titulo: tituloBotonServicio(s.nombreCorto, s.precioBs) })),
    };
  }
  return {
    tipo: "lista",
    texto,
    boton: "Ver servicios",
    secciones: [
      {
        titulo: "Servicios",
        filas: servicios.slice(0, LIMITES.filasPorLista).map((s) => ({
          id: `s:${s.id}`,
          titulo: recortar(s.nombre, LIMITES.caracteresFila),
          descripcion: bs(s.precioBs),
        })),
      },
    ],
  };
}

/** Texto del botón de "lo de siempre": "Corte, hoy 16:00" (o "Sí, hoy 16:00" si no entra). */
export function tituloSiempre(s: Servicio, ms: number, ctx: Contexto): { titulo: string; mencionarEnCuerpo: boolean } {
  const cuando = `${etiquetaDia(ms, ctx.ahora, ctx.local.zona).toLowerCase()} ${hora(ms, ctx.local.zona)}`;
  const completo = `${s.nombreCorto}, ${cuando}`;
  if (largo(completo) <= LIMITES.caracteresBoton) return { titulo: completo, mencionarEnCuerpo: false };
  return { titulo: recortar(`Sí, ${cuando}`, LIMITES.caracteresBoton), mencionarEnCuerpo: true };
}

// ---------------------------------------------------------------------------
// Flujos
// ---------------------------------------------------------------------------

function resultado(estado: Partial<EstadoConv>, salientes: Saliente[], efectos: Efecto[] = []): Resultado {
  return { estado: { ...ESTADO_INICIAL, ...estado }, salientes, efectos };
}

function saludar(ctx: Contexto, conPista = false): Resultado {
  const { cliente } = ctx;
  if (cliente.reserva) return mostrarReserva(ctx, conPista);
  const habitual = servicioPorId(ctx, cliente.servicioHabitualId);
  if (habitual) return proponerSiempre(ctx, habitual, conPista);
  const p = preguntarHora(ctx, { encabezado: encabezadoLocal(ctx), pista: conPista });
  return resultado({ paso: p.hayHorarios ? "hora" : "libre", ofrecidos: p.ofrecidos }, [p.saliente]);
}

function proponerSiempre(ctx: Contexto, habitual: Servicio, conPista = false): Resultado {
  const [propuesta] = primerosLibres(ctx.local, ctx.ocupados, ctx.ahora, 1);
  const hola = `Hola ${nombreCliente(ctx)} 👋`;
  if (!propuesta) {
    return resultado({ paso: "libre" }, [{ tipo: "texto", texto: `${hola}\nEsta semana ya no quedan horarios libres.\n${pista(ctx)}` }]);
  }
  const { titulo, mencionarEnCuerpo } = tituloSiempre(habitual, propuesta, ctx);
  const situacion = fraseSituacion(ctx, propuesta);
  let pregunta = situacion
    ? `${situacion} ¿Lo de siempre, ${etiquetaDia(propuesta, ctx.ahora, ctx.local.zona).toLowerCase()}?`
    : "¿Lo de siempre?";
  if (mencionarEnCuerpo) pregunta += ` ${habitual.nombre}, ${cuandoEnFrase(propuesta, ctx.ahora, ctx.local.zona)}.`;
  const botones: Boton[] = [
    { id: `hs:${propuesta}:${habitual.id}`, titulo },
    { id: "otra_hora", titulo: "Otra hora" },
  ];
  if (ctx.local.servicios.length > 1) botones.push({ id: "otro_serv", titulo: "Otro servicio" });
  const texto = [`${hola} ${pregunta}`, conPista ? pista(ctx) : null].filter(Boolean).join("\n");
  return resultado({ paso: "siempre", propuesta, servicioId: habitual.id, ofrecidos: [propuesta] }, [
    { tipo: "botones", texto, botones },
  ]);
}

function mostrarReserva(ctx: Contexto, conPista = false): Resultado {
  const r = ctx.cliente.reserva!;
  const texto = [`Tienes reserva ${cuandoEnFrase(r.inicio, ctx.ahora, ctx.local.zona)}.`, conPista ? pista(ctx) : null]
    .filter(Boolean)
    .join("\n");
  return resultado({ paso: "reserva" }, [
    {
      tipo: "botones",
      texto,
      botones: [
        { id: "cambiar", titulo: "Cambiar hora" },
        { id: "cancelar", titulo: "Cancelar" },
        { id: "ok", titulo: "Está bien" },
      ],
    },
  ]);
}

function cambiarHora(ctx: Contexto): Resultado {
  const r = ctx.cliente.reserva;
  if (!r) return saludar(ctx);
  const p = preguntarHora(ctx, { cuerpo: "¿A qué hora te la cambio?" });
  return resultado({ paso: p.hayHorarios ? "hora" : "libre", servicioId: r.servicioId, cambiando: r.id, ofrecidos: p.ofrecidos }, [p.saliente]);
}

function cancelar(ctx: Contexto): Resultado {
  const r = ctx.cliente.reserva;
  if (!r) return resultado({ paso: "libre" }, [{ tipo: "texto", texto: "No tienes reservas pendientes." }]);
  const nombre = nombreCliente(ctx);
  const esHoy = etiquetaDia(r.inicio, ctx.ahora, ctx.local.zona) === "Hoy";
  const aviso = esHoy
    ? `${nombre} canceló las ${hora(r.inicio, ctx.local.zona)}. Quedó libre.`
    : `${nombre} canceló su reserva ${deCuando(r.inicio, ctx.ahora, ctx.local.zona)}. Quedó libre.`;
  const efectos: Efecto[] = [
    { tipo: "cancelar_reserva", reservaId: r.id },
    { tipo: "avisar_dueno", texto: aviso },
  ];
  const cancelada = `Cancelada tu reserva ${deCuando(r.inicio, ctx.ahora, ctx.local.zona)}.`;
  // Para ofrecer otra hora, la reserva cancelada ya no cuenta como propia.
  const sinReserva: Contexto = { ...ctx, cliente: { ...ctx.cliente, reserva: null } };
  const p = preguntarHora(sinReserva, { cuerpo: `${cancelada} ¿Quieres otra hora?`, excluir: [r.inicio] });
  if (!p.hayHorarios) return resultado({ paso: "libre" }, [{ tipo: "texto", texto: cancelada }], efectos);
  return resultado({ paso: "hora", servicioId: r.servicioId, ofrecidos: p.ofrecidos }, [p.saliente], efectos);
}

function pedirContacto(ctx: Contexto): Resultado {
  const { local } = ctx;
  return resultado(
    { paso: "libre" },
    [{ tipo: "contacto", texto: "Te paso su contacto 👉", nombre: local.nombreDueno || local.nombre, telefono: local.telefonoDueno }],
    [
      { tipo: "avisar_dueno", texto: `${nombreCliente(ctx)} quiere hablar contigo: ${ctx.cliente.telefono}.` },
      { tipo: "evento", nombre: "pidio_contacto" },
    ],
  );
}

/** El horario elegido: valida, y si falta el servicio lo pregunta. */
function elegirHora(ctx: Contexto, e: EstadoConv, ms: number): Resultado {
  const problema = problemaConHorario(ctx, ms);
  if (problema) return reofrecer(ctx, e, problema, ms);
  const servicio =
    servicioPorId(ctx, e.servicioId) ?? (ctx.local.servicios.length === 1 ? ctx.local.servicios[0] : null);
  if (servicio) return confirmar(ctx, e, ms, servicio);
  return resultado({ paso: "servicio", hora: ms, cambiando: e.cambiando }, [preguntarServicio(ctx)]);
}

function elegirServicio(ctx: Contexto, e: EstadoConv, servicio: Servicio): Resultado {
  const ms = e.hora ?? e.propuesta;
  if (ms != null) {
    const problema = problemaConHorario(ctx, ms);
    if (problema) return reofrecer(ctx, { ...e, servicioId: servicio.id }, problema, ms);
    return confirmar(ctx, e, ms, servicio);
  }
  const p = preguntarHora(ctx, {});
  return resultado({ paso: p.hayHorarios ? "hora" : "libre", servicioId: servicio.id, cambiando: e.cambiando, ofrecidos: p.ofrecidos }, [p.saliente]);
}

type Problema = "paso" | "ocupado" | "invalido";

function problemaConHorario(ctx: Contexto, ms: number): Problema | null {
  if (ms <= ctx.ahora) return "paso";
  if (!esTurno(ms, ctx.local)) return "invalido";
  if (!estaLibre(ms, ctx.local, ocupadosSinPropia(ctx))) return "ocupado";
  return null;
}

function reofrecer(ctx: Contexto, e: EstadoConv, problema: Problema, pedido: number): Resultado {
  const cuerpo =
    problema === "paso"
      ? "Ese horario ya pasó."
      : problema === "ocupado"
        ? "Uy, ese horario se acaba de ocupar."
        : `A las ${hora(pedido, ctx.local.zona)} no tengo.`;
  const p = preguntarHora(ctx, { cuerpo, cerca: problema === "invalido" ? pedido : undefined });
  return resultado(
    { paso: p.hayHorarios ? "hora" : "libre", servicioId: e.servicioId, cambiando: e.cambiando, ofrecidos: p.ofrecidos },
    [p.saliente],
  );
}

function confirmar(ctx: Contexto, e: EstadoConv, ms: number, servicio: Servicio): Resultado {
  const nombre = nombreCliente(ctx);
  const { zona } = ctx.local;
  const detalle = `${etiquetaHorario(ms, ctx.ahora, zona)} · ${servicio.nombre} · ${bs(servicio.precioBs)}`;
  const propia = ctx.cliente.reserva;
  if (propia && (e.cambiando === propia.id || e.cambiando == null)) {
    if (propia.inicio === ms && propia.servicioId === servicio.id) {
      return resultado({ paso: "libre" }, [{ tipo: "texto", texto: `Ya tienes esa hora, ${nombre} 👍\n${detalle}` }]);
    }
    return resultado(
      { paso: "libre" },
      [{ tipo: "texto", texto: `Listo, ${nombre} ✅ Cambiamos tu hora.\n${detalle}\nSi no puedes venir, escribe "cancelar".` }],
      [
        { tipo: "mover_reserva", reservaId: propia.id, inicio: ms, fin: finDe(ctx, ms) },
        {
          tipo: "avisar_dueno",
          texto: `${nombre} cambió su hora: ahora ${cuandoEnFrase(ms, ctx.ahora, zona)} (antes ${hora(propia.inicio, zona)}).`,
        },
      ],
    );
  }
  return resultado(
    { paso: "libre" },
    [{ tipo: "texto", texto: `Listo, ${nombre} ✅\n${detalle}\nSi no puedes venir, escribe "cancelar".` }],
    [
      {
        tipo: "crear_reserva",
        inicio: ms,
        fin: finDe(ctx, ms),
        servicioId: servicio.id,
        precioBs: servicio.precioBs,
        nombre,
        telefono: ctx.cliente.telefono,
      },
      {
        tipo: "avisar_dueno",
        texto: `Nueva reserva: ${nombre}, ${cuandoEnFrase(ms, ctx.ahora, zona)}, ${servicio.nombre.toLowerCase()} ${bs(servicio.precioBs)}`,
      },
    ],
  );
}

/** No entendió: repite la pregunta en curso y agrega la pista del contacto. */
function noEntendido(ctx: Contexto, e: EstadoConv): Resultado {
  const marca: Efecto = { tipo: "evento", nombre: "no_entendido" };
  let r: Resultado;
  switch (e.paso) {
    case "hora": {
      const p = preguntarHora(ctx, { pista: true });
      r = resultado({ ...e, ofrecidos: p.ofrecidos, paso: p.hayHorarios ? "hora" : "libre" }, [p.saliente]);
      break;
    }
    case "servicio":
      r = resultado(e, [preguntarServicio(ctx, { pista: true })]);
      break;
    case "siempre": {
      const habitual = servicioPorId(ctx, e.servicioId);
      r = habitual ? proponerSiempre(ctx, habitual, true) : saludar(ctx, true);
      break;
    }
    case "reserva":
      r = ctx.cliente.reserva ? mostrarReserva(ctx, true) : saludar(ctx, true);
      break;
    default:
      r = saludar(ctx, true);
  }
  return { ...r, efectos: [...r.efectos, marca] };
}

// ---------------------------------------------------------------------------
// Entrada
// ---------------------------------------------------------------------------

function porId(e: EstadoConv, id: string, ctx: Contexto): Resultado {
  const [clave, a, b] = id.split(":");
  switch (clave) {
    case "h":
      return elegirHora(ctx, e, Number(a));
    case "s": {
      const s = servicioPorId(ctx, Number(a));
      return s ? elegirServicio(ctx, e, s) : resultado(e, [preguntarServicio(ctx)]);
    }
    case "hs": {
      const s = servicioPorId(ctx, Number(b));
      if (!s) return saludar(ctx);
      return elegirHora(ctx, { ...e, servicioId: s.id }, Number(a));
    }
    case "otra_hora": {
      const p = listaHoras(ctx, e.ofrecidos ?? []);
      return resultado({ ...e, paso: p.hayHorarios ? "hora" : "libre", hora: null, ofrecidos: p.ofrecidos }, [p.saliente]);
    }
    case "otro_serv": {
      const propuesta = e.propuesta;
      return resultado({ paso: "servicio", hora: propuesta, propuesta, cambiando: e.cambiando }, [preguntarServicio(ctx)]);
    }
    case "cambiar":
      return cambiarHora(ctx);
    case "cancelar":
      return cancelar(ctx);
    case "ok":
      return resultado({ paso: "libre" }, [{ tipo: "texto", texto: `👍 Te esperamos, ${nombreCliente(ctx)}.` }]);
    case "voy": {
      const r = ctx.cliente.reserva;
      if (!r || r.id !== Number(a)) return saludar(ctx);
      return resultado({ paso: "libre" }, [{ tipo: "texto", texto: `👍 Te esperamos, ${nombreCliente(ctx)}.` }], [
        { tipo: "confirmar_reserva", reservaId: r.id },
      ]);
    }
    case "novoy": {
      const r = ctx.cliente.reserva;
      if (!r || r.id !== Number(a)) return resultado({ paso: "libre" }, [{ tipo: "texto", texto: "No tienes reservas pendientes." }]);
      return cancelar(ctx);
    }
    default:
      return saludar(ctx);
  }
}

function porTexto(e: EstadoConv, texto: string, ctx: Contexto): Resultado {
  const n = normalizar(texto);
  if (!n) return noEntendido(ctx, e);
  if (esCancelar(n)) return cancelar(ctx);
  if (pideContacto(n, ctx.local)) return pedirContacto(ctx);
  if (e.paso === "libre") return saludar(ctx);

  switch (e.paso) {
    case "hora": {
      if (pideOtra(n)) return porId(e, "otra_hora", ctx);
      const pedido = interpretarHora(n, ctx.local, ctx.ahora);
      if (pedido) {
        if (!pedido.exacta) return reofrecer(ctx, e, "invalido", pedido.ms);
        return elegirHora(ctx, e, pedido.ms);
      }
      const s = buscarServicio(n, ctx.local.servicios);
      if (s && e.servicioId == null) {
        const p = preguntarHora(ctx, {});
        return resultado({ ...e, servicioId: s.id, ofrecidos: p.ofrecidos }, [p.saliente]);
      }
      if (/\bmanana\b/.test(n)) {
        const desde = sumarDia(ctx);
        const p = preguntarHora(ctx, { desde, cuerpo: "¿A qué hora?" });
        return resultado({ ...e, ofrecidos: p.ofrecidos }, [p.saliente]);
      }
      break;
    }
    case "servicio": {
      const s = buscarServicio(n, ctx.local.servicios);
      if (s) return elegirServicio(ctx, e, s);
      break;
    }
    case "siempre": {
      if (esSi(n) && e.propuesta != null && e.servicioId != null) return elegirHora(ctx, e, e.propuesta);
      if (pideOtra(n) || esNo(n)) return porId(e, "otra_hora", ctx);
      const s = buscarServicio(n, ctx.local.servicios);
      if (s && e.propuesta != null) return elegirServicio(ctx, { ...e, hora: e.propuesta }, s);
      const pedido = interpretarHora(n, ctx.local, ctx.ahora);
      if (pedido) {
        if (!pedido.exacta) return reofrecer(ctx, e, "invalido", pedido.ms);
        return elegirHora(ctx, e, pedido.ms);
      }
      break;
    }
    case "reserva": {
      if (/\bcambi\w*\b|\bmover\b|\botra hora\b/.test(n)) return cambiarHora(ctx);
      if (esSi(n) || /\b(gracias|ok|listo|esta bien|dale)\b/.test(n)) return porId(e, "ok", ctx);
      break;
    }
  }
  if (esSaludo(n)) return saludar(ctx);
  return noEntendido(ctx, e);
}

function sumarDia(ctx: Contexto): ClaveDia {
  return sumarDias(claveDia(ctx.ahora, ctx.local.zona), 1);
}

export function responder(estado: EstadoConv | null | undefined, entrante: Entrante, ctx: Contexto): Resultado {
  const e: EstadoConv = { ...ESTADO_INICIAL, ...(estado ?? {}) };
  if (entrante.tipo === "texto") return porTexto(e, entrante.texto, ctx);
  return porId(e, entrante.id, ctx);
}
