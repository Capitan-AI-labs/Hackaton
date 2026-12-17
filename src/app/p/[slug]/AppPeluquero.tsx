"use client";
// App del peluquero (secciones 9.1, 9.2 y 10). La pantalla cambia primero y
// guarda después: cada toque se encola, se dibuja al instante y se manda al
// servidor en orden. Sin señal, la cola espera y se reintenta sola.

import { AnimatePresence, motion } from "motion/react-sync";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ACTIVAS } from "@/engine/agenda";
import { bs } from "@/engine/formato";
import { hora } from "@/engine/tiempo";
import type { Reserva, Servicio } from "@/engine/tipos";
import type { AccionApp, EstadoApp, RespuestaAccion } from "@/compartido/tipos-app";
import { aplicarCola, conIdsReales, type DatosVista, type Op } from "@/cliente/cola";
import { desfase, useAhora, useMovimientoReducido } from "@/cliente/reloj";
import { desbloquearAudio, sonarReserva, sonarTic, vibrar } from "@/cliente/sonido";
import { useStream, type EventoStream } from "@/cliente/useStream";
import { Aviso, BarraPestanas, BotonGrande, Encabezado, FranjaSinSenal, type Pestana } from "@/ui/basicos";
import { PestanaHoy, type Direccion } from "./PestanaHoy";
import { PestanaPlata } from "./PestanaPlata";
import { Hojas, type HojaEstado } from "./Hojas";
import { CURVA } from "./vivos";

interface AvisoApp {
  n: number;
  texto: string;
  deshacer?: () => void;
  ms: number;
}

let contadorTemp = 0;
function nuevoCid(): string {
  // crypto.randomUUID solo existe en https: en la red local se usa esto.
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function nombreDe(r: Reserva): string {
  return r.nombre?.trim() || "Cliente";
}

interface Guardado {
  epoca: string;
  servidor: EstadoApp;
  cola: Op[];
}

export function AppPeluquero({ inicial, slug, token }: { inicial: EstadoApp; slug: string; token: string }) {
  const clave = `capitan:${slug}`;
  const [servidor, setServidor] = useState<EstadoApp>(inicial);
  const [cola, setCola] = useState<Op[]>([]);
  const colaRef = useRef<Op[]>([]);
  const servidorRef = useRef(inicial);
  const mapaIds = useRef(new Map<number, number>());
  const procesando = useRef(false);
  const refrescoPendiente = useRef(false);
  const [offset, setOffset] = useState(() => desfase(inicial.ahora));
  const ahora = useAhora(offset, 15_000);
  const [sinSenal, setSinSenal] = useState(false);
  const [pestana, setPestana] = useState<Pestana>("hoy");
  const [aviso, setAviso] = useState<AvisoApp | null>(null);
  const [sonido, setSonido] = useState(true);
  const sonidoRef = useRef(true);
  const [recien, setRecien] = useState<Set<number>>(() => new Set());
  const [hoja, setHoja] = useState<HojaEstado>(null);
  const [direccion, setDireccion] = useState<Direccion>("avanza");
  const reducido = useMovimientoReducido();
  const local = servidor.local;

  // ---- Avisos (uno a la vez; el nuevo reemplaza al anterior)

  const mostrarAviso = useCallback((texto: string, deshacer?: () => void, ms = 5000) => {
    setAviso({ n: Date.now() + Math.random(), texto, deshacer, ms });
  }, []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso((a) => (a?.n === aviso.n ? null : a)), aviso.ms);
    return () => clearTimeout(t);
  }, [aviso]);

  // ---- Estado del servidor

  const guardar = useCallback(() => {
    try {
      const g: Guardado = { epoca: servidorRef.current.epoca, servidor: servidorRef.current, cola: colaRef.current };
      localStorage.setItem(clave, JSON.stringify(g));
    } catch {}
  }, [clave]);

  const recibir = useCallback(
    (e: EstadoApp) => {
      const s = servidorRef.current;
      if (e.epoca !== s.epoca) {
        // Se reinició el demo: lo encolado era del mundo anterior.
        colaRef.current = [];
        setCola([]);
        mapaIds.current.clear();
      } else if (e.version < s.version) return;
      servidorRef.current = e;
      setServidor(e);
      setOffset(desfase(e.ahora));
      guardar();
    },
    [guardar],
  );

  const refrescar = useCallback(async () => {
    if (colaRef.current.length > 0 || procesando.current) {
      refrescoPendiente.current = true;
      return;
    }
    try {
      const r = await fetch(`/api/p/${slug}?k=${encodeURIComponent(token)}`, { cache: "no-store" });
      if (!r.ok) return;
      recibir((await r.json()) as EstadoApp);
      setSinSenal(false);
    } catch {
      setSinSenal(true);
    }
  }, [slug, token, recibir]);

  // ---- Cola de cambios

  const procesar = useCallback(async () => {
    if (procesando.current) return;
    procesando.current = true;
    try {
      while (colaRef.current.length > 0) {
        const op = colaRef.current[0];
        let r: Response;
        try {
          r = await fetch(`/api/p/${slug}?k=${encodeURIComponent(token)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cid: op.cid, accion: conIdsReales(op.accion, mapaIds.current) }),
          });
        } catch {
          setSinSenal(true);
          await new Promise((ok) => setTimeout(ok, 3000));
          continue;
        }
        if (r.status >= 500) {
          setSinSenal(false);
          mostrarAviso("No se pudo guardar. Reintentando…", undefined, 3000);
          await new Promise((ok) => setTimeout(ok, 3000));
          continue;
        }
        setSinSenal(false);
        const datos = (await r.json().catch(() => null)) as RespuestaAccion | null;
        if (op.tempId != null && datos?.id != null) mapaIds.current.set(op.tempId, datos.id);
        colaRef.current = colaRef.current.slice(1);
        setCola(colaRef.current);
        if (datos?.estado) recibir(datos.estado);
        else guardar();
        if (datos && !datos.ok && datos.error) mostrarAviso(datos.error, undefined, 4000);
      }
    } finally {
      procesando.current = false;
    }
    if (refrescoPendiente.current) {
      refrescoPendiente.current = false;
      void refrescar();
    }
  }, [slug, token, recibir, guardar, mostrarAviso, refrescar]);

  const encolar = useCallback(
    (accion: AccionApp, crea = false): Op => {
      const op: Op = { cid: nuevoCid(), accion, tempId: crea ? -++contadorTemp : undefined, ahora: Date.now() + offset };
      colaRef.current = [...colaRef.current, op];
      setCola(colaRef.current);
      guardar();
      void procesar();
      return op;
    },
    [offset, guardar, procesar],
  );

  /** Id real si ya se conoce (para deshacer algo recién creado). */
  const real = (id: number) => mapaIds.current.get(id) ?? id;

  // ---- Al abrir: recuperar lo que quedó sin mandar (sin señal) y el sonido

  useEffect(() => {
    try {
      const s = localStorage.getItem("capitan:sonido");
      if (s != null) {
        setSonido(s === "1");
        sonidoRef.current = s === "1";
      }
      const g = JSON.parse(localStorage.getItem(clave) ?? "null") as Guardado | null;
      if (g && g.epoca === inicial.epoca && g.cola?.length) {
        colaRef.current = g.cola;
        setCola(g.cola);
        for (const op of g.cola) if (op.tempId != null && op.tempId <= -contadorTemp) contadorTemp = -op.tempId + 1;
        void procesar();
      }
    } catch {}
    const desbloquear = () => desbloquearAudio();
    window.addEventListener("pointerdown", desbloquear, { passive: true });
    const enLinea = () => {
      setSinSenal(false);
      void procesar();
      void refrescar();
    };
    const fueraDeLinea = () => setSinSenal(true);
    const visible = () => document.visibilityState === "visible" && void refrescar();
    window.addEventListener("online", enLinea);
    window.addEventListener("offline", fueraDeLinea);
    document.addEventListener("visibilitychange", visible);
    const cada = setInterval(() => void refrescar(), 30_000);
    return () => {
      window.removeEventListener("pointerdown", desbloquear);
      window.removeEventListener("online", enLinea);
      window.removeEventListener("offline", fueraDeLinea);
      document.removeEventListener("visibilitychange", visible);
      clearInterval(cada);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Tiempo real

  const canceladaPorCliente = useRef<number | null>(null);
  useStream(slug, (e: EventoStream) => {
    if (e.tipo === "reinicio") {
      colaRef.current = [];
      setCola([]);
      mapaIds.current.clear();
      setHoja(null);
      setAviso(null);
      void refrescar();
    } else if (e.tipo === "agenda") {
      if (e.motivo === "cancelada" && e.reservaId) canceladaPorCliente.current = e.reservaId;
      void refrescar();
    } else if (e.tipo === "hola") {
      void refrescar();
    }
  });

  // ---- Lo que se ve: estado confirmado + cambios en cola

  const vista: DatosVista = useMemo(() => {
    const base: DatosVista = {
      reservas: servidor.reservas,
      bloqueos: servidor.bloqueos,
      servicios: servidor.local.servicios,
      duracionMin: servidor.local.duracionMin,
    };
    return aplicarCola(
      base,
      cola.map((op) => ({ ...op, accion: conIdsReales(op.accion, mapaIds.current) })),
    );
  }, [servidor, cola]);

  // ---- Reservas que entran solas (10.2) y cancelaciones del cliente

  const conocidas = useRef<{ epoca: string; ids: Set<number>; estados: Map<number, string> }>({
    epoca: inicial.epoca,
    ids: new Set(inicial.reservas.map((r) => r.id)),
    estados: new Map(inicial.reservas.map((r) => [r.id, r.estado])),
  });
  useEffect(() => {
    const c = conocidas.current;
    const ids = new Set(servidor.reservas.map((r) => r.id));
    const estados = new Map(servidor.reservas.map((r) => [r.id, r.estado] as [number, string]));
    if (c.epoca !== servidor.epoca) {
      conocidas.current = { epoca: servidor.epoca, ids, estados };
      return;
    }
    const nuevas = servidor.reservas.filter((r) => !c.ids.has(r.id) && r.origen === "bot" && ACTIVAS.has(r.estado));
    const canceladaId = canceladaPorCliente.current;
    const cancelada = canceladaId != null ? servidor.reservas.find((r) => r.id === canceladaId && r.estado === "cancelada" && c.estados.get(r.id) !== "cancelada") : null;
    conocidas.current = { epoca: servidor.epoca, ids, estados };
    if (nuevas.length > 0) {
      const r = nuevas[0];
      setRecien((s) => new Set([...s, ...nuevas.map((x) => x.id)]));
      setTimeout(() => setRecien((s) => new Set([...s].filter((id) => !nuevas.some((x) => x.id === id)))), 1400);
      vibrar([8, 40, 8]);
      if (sonidoRef.current) sonarReserva();
      const yaFestejada = (() => {
        try {
          return localStorage.getItem(`${clave}:primera`) === String(r.id);
        } catch {
          return false;
        }
      })();
      if (r.id === servidor.primeraBotId && !yaFestejada) {
        try {
          localStorage.setItem(`${clave}:primera`, String(r.id));
        } catch {}
        mostrarAviso("Tu primera reserva por WhatsApp 🎉", undefined, 6000);
      } else {
        mostrarAviso(`Nueva reserva: ${nombreDe(r)}, ${hora(r.inicio, local.zona)}`, undefined, 4000);
      }
    } else if (cancelada) {
      canceladaPorCliente.current = null;
      mostrarAviso(`${nombreDe(cancelada)} canceló las ${hora(cancelada.inicio, local.zona)}. Quedó libre.`, undefined, 4000);
    }
  }, [servidor, clave, local.zona, mostrarAviso]);

  // ---- Acciones del peluquero (ninguna pide confirmación; todas se deshacen)

  const servicioDe = (id: number | null): Servicio | undefined => vista.servicios.find((s) => s.id === id);

  function llego(r: Reserva) {
    vibrar(12);
    if (sonidoRef.current) sonarTic();
    const previo = r.estado;
    setDireccion("llego");
    encolar({ tipo: "llego", id: r.id });
    mostrarAviso(`${nombreDe(r)} llegó · ${bs(r.precioBs)}`, () => {
      setDireccion("vuelve");
      encolar({ tipo: "restaurar", id: real(r.id), estado: previo });
    });
  }

  function noVino(r: Reserva) {
    vibrar(12);
    const previo = r.estado;
    setDireccion("novino");
    encolar({ tipo: "no_vino", id: r.id });
    mostrarAviso(`${nombreDe(r)} no vino`, () => {
      setDireccion("vuelve");
      encolar({ tipo: "restaurar", id: real(r.id), estado: previo });
    });
  }

  function cancelar(r: Reserva) {
    const previo = r.estado;
    setDireccion("novino");
    encolar({ tipo: "cancelar", id: r.id });
    mostrarAviso(`Reserva de ${nombreDe(r)} cancelada`, () => {
      setDireccion("vuelve");
      encolar({ tipo: "restaurar", id: real(r.id), estado: previo });
    });
  }

  function sinReserva(s: Servicio) {
    vibrar(12);
    if (sonidoRef.current) sonarTic();
    const op = encolar({ tipo: "sin_reserva", servicioId: s.id }, true);
    setHoja(null);
    mostrarAviso(`Cliente sin reserva · ${bs(s.precioBs)}`, () => encolar({ tipo: "borrar", id: real(op.tempId!) }));
  }

  function anotar(inicio: number, s: Servicio, nombre: string) {
    const op = encolar({ tipo: "anotar", inicio, servicioId: s.id, nombre }, true);
    setHoja(null);
    mostrarAviso(`Anotado: ${nombre.trim() || "Cliente"}, ${hora(inicio, local.zona)}`, () => encolar({ tipo: "borrar", id: real(op.tempId!) }));
  }

  function bloquear(inicio: number) {
    const fin = inicio + local.duracionMin * 60_000;
    const op = encolar({ tipo: "bloquear", inicio, fin }, true);
    setHoja(null);
    mostrarAviso(`${hora(inicio, local.zona)} bloqueado`, () => encolar({ tipo: "desbloquear", id: real(op.tempId!) }));
  }

  function desbloquear(id: number, inicio: number, fin: number) {
    encolar({ tipo: "desbloquear", id });
    setHoja(null);
    mostrarAviso(`${hora(inicio, local.zona)} libre otra vez`, () => encolar({ tipo: "bloquear", inicio, fin }, true));
  }

  function cambiarPrecio(s: Servicio, precio: number) {
    const previo = s.precioBs;
    if (precio === previo) return;
    encolar({ tipo: "precio", servicioId: s.id, precioBs: precio });
    mostrarAviso(`${s.nombre} ahora a ${bs(precio)}`, () => encolar({ tipo: "precio", servicioId: s.id, precioBs: previo }));
  }

  function alternarSonido() {
    const nuevo = !sonido;
    setSonido(nuevo);
    sonidoRef.current = nuevo;
    desbloquearAudio();
    if (nuevo) sonarTic();
    try {
      localStorage.setItem("capitan:sonido", nuevo ? "1" : "0");
    } catch {}
  }

  const enHoy = pestana === "hoy";
  return (
    <div
      className="relative mx-auto flex h-[100dvh] max-w-[480px] flex-col overflow-hidden bg-papel"
      style={{ "--acento": local.color } as React.CSSProperties}
    >
      {sinSenal && <FranjaSinSenal />}
      <Encabezado nombre={local.nombre} ejemplo={local.ejemplo} sonido={sonido} onSonido={alternarSonido} />

      <main className="relative min-h-0 flex-1 overflow-x-clip overflow-y-auto">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pestana}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducido ? 0.12 : 0.09 }}
          >
            {enHoy ? (
              <PestanaHoy
                local={local}
                vista={vista}
                ahora={ahora}
                direccion={direccion}
                recien={recien}
                reducido={reducido}
                onLlego={llego}
                onNoVino={noVino}
                onVerPlata={() => setPestana("plata")}
                onFila={(h) => setHoja(h)}
                onQr={() => window.open(servidor.urlQr, "_blank")}
                servicioDe={servicioDe}
              />
            ) : (
              <PestanaPlata plata={servidor.plata} local={local} reservas={vista.reservas} ahora={ahora} reducido={reducido} servicioDe={servicioDe} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <div className="pointer-events-none absolute inset-x-4 z-30" style={{ bottom: enHoy ? 64 + 88 + 8 : 64 + 12 }}>
        <AnimatePresence>
          {aviso && (
            <motion.div
              key={aviso.n}
              className="pointer-events-auto"
              initial={reducido ? { opacity: 0 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducido ? { opacity: 0 } : { opacity: 0, y: 16 }}
              transition={{ duration: reducido ? 0.12 : 0.24, ease: CURVA }}
            >
              <Aviso
                texto={aviso.texto}
                accion={aviso.deshacer ? "Deshacer" : undefined}
                onAccion={() => {
                  aviso.deshacer?.();
                  setAviso(null);
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {enHoy && (
        <div className="shrink-0 bg-papel px-4 pt-2 pb-4">
          <BotonGrande variante="tinta" className="w-full" interactivo onClick={() => setHoja({ tipo: "cliente" })}>
            + Cliente
          </BotonGrande>
        </div>
      )}
      <BarraPestanas activa={pestana} onCambio={setPestana} />

      <Hojas
        hoja={hoja}
        onCerrar={() => setHoja(null)}
        onCambiar={setHoja}
        local={local}
        vista={vista}
        ahora={ahora}
        reducido={reducido}
        servicioDe={servicioDe}
        onLlego={(r) => {
          setHoja(null);
          llego(r);
        }}
        onNoVino={(r) => {
          setHoja(null);
          noVino(r);
        }}
        onCancelar={(r) => {
          setHoja(null);
          cancelar(r);
        }}
        onSinReserva={sinReserva}
        onAnotar={anotar}
        onBloquear={bloquear}
        onDesbloquear={desbloquear}
        onPrecio={cambiarPrecio}
      />
    </div>
  );
}
