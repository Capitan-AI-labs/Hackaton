"use client";
// Simulador de WhatsApp (sección 9.3). El chat es de verdad: cada mensaje va
// al servidor, pasa por el motor y vuelve. Solo el "teléfono" es simulado.

import { AnimatePresence, motion } from "motion/react-sync";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { ClienteSimulado } from "@/compartido/demo";
import type { EstadoChat, MensajeChat } from "@/compartido/tipos-app";
import { hora } from "@/engine/tiempo";
import type { Entrante, Saliente } from "@/engine/tipos";
import { BarraEscritura, Burbuja, ChatEncabezado, ChipChat, Escribiendo, HojaListaWA, MensajeBot } from "@/ui/chat";
import { desfase, useFase, useMovimientoReducido } from "@/cliente/reloj";
import { useStream, type EventoStream } from "@/cliente/useStream";

const CURVA = [0.16, 1, 0.3, 1] as const;
const ESCRIBIENDO_MS = 500;

type Lista = Extract<Saliente, { tipo: "lista" }>;

function ordenar(a: MensajeChat[]): MensajeChat[] {
  return [...a].sort((x, y) => x.id - y.id);
}

function unir(actual: MensajeChat[], nuevos: MensajeChat[]): MensajeChat[] {
  const porId = new Map(actual.map((m) => [m.id, m]));
  for (const m of nuevos) porId.set(m.id, m);
  return ordenar([...porId.values()]);
}

function textoDeEntrante(e: Entrante): string {
  return e.tipo === "texto" ? e.texto : e.titulo;
}

function idsDe(s: Saliente): string[] {
  if (s.tipo === "botones") return s.botones.map((b) => b.id);
  if (s.tipo === "lista") return s.secciones.flatMap((x) => x.filas.map((f) => f.id));
  return [];
}

/** Los tres puntitos animados; el cuadro a cuadro vive aquí y no re-dibuja el chat. */
function EscribiendoVivo() {
  const fase = useFase(true);
  return <Escribiendo fase={fase} />;
}

export function Simulador({
  slug,
  rol,
  inicial,
  clientes,
  telefonoInicial,
  zona,
}: {
  slug: string;
  rol: "cliente" | "dueno";
  inicial: EstadoChat;
  clientes: ClienteSimulado[];
  telefonoInicial: string;
  zona: string;
}) {
  const local = inicial.local;
  const [telefono, setTelefono] = useState(telefonoInicial);
  const [mensajes, setMensajes] = useState<MensajeChat[]>(inicial.mensajes);
  const [pendiente, setPendiente] = useState<MensajeChat | null>(null);
  const [offset, setOffset] = useState(() => desfase(inicial.ahora));
  const [escribiendo, setEscribiendo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [texto, setTexto] = useState("");
  const [lista, setLista] = useState<Lista | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const animar = useRef(new Set<number>());
  const scroll = useRef<HTMLDivElement>(null);
  const primeraVez = useRef(true);
  const reducido = useMovimientoReducido();

  const cliente = clientes.find((c) => c.telefono === telefono) ?? clientes[0];
  const esDueno = rol === "dueno";

  // ---- Datos

  const cargar = useCallback(
    async (tel: string, desde: number) => {
      const q = esDueno ? "rol=dueno" : `tel=${encodeURIComponent(tel)}`;
      const r = await fetch(`/api/sim/${slug}?${q}&desde=${desde}`, { cache: "no-store" });
      if (!r.ok) return null;
      return (await r.json()) as EstadoChat;
    },
    [slug, esDueno],
  );

  const ponerseAlDia = useCallback(
    async (todo = false) => {
      const ultimo = todo ? 0 : mensajes.reduce((m, x) => Math.max(m, x.id), 0);
      const datos = await cargar(telefono, ultimo);
      if (!datos) return;
      setOffset(desfase(datos.ahora));
      if (todo) {
        setMensajes(ordenar(datos.mensajes));
        return;
      }
      for (const m of datos.mensajes) animar.current.add(m.id);
      if (datos.mensajes.length) setMensajes((a) => unir(a, datos.mensajes));
    },
    [cargar, mensajes, telefono],
  );

  const ponerseAlDiaRef = useRef(ponerseAlDia);
  useLayoutEffect(() => {
    ponerseAlDiaRef.current = ponerseAlDia;
  });

  // Mientras se espera una respuesta, los avisos del tiempo real se guardan
  // para después: así el "escribiendo…" nunca se salta.
  const refrescoPendiente = useRef(false);
  useStream(slug, (e: EventoStream) => {
    if (e.tipo === "reinicio") {
      setPendiente(null);
      setEscribiendo(false);
      setLista(null);
      void ponerseAlDia(true);
    } else if (e.tipo === "hola" || (e.tipo === "mensaje" && e.telefono === telefono)) {
      if (ocupado) refrescoPendiente.current = true;
      else void ponerseAlDia();
    }
  });

  // ---- Enviar

  async function mandar(entrante: Entrante) {
    if (ocupado) return;
    setOcupado(true);
    setLista(null);
    const t0 = performance.now();
    const temporal: MensajeChat = { id: -1, direccion: "in", cuerpo: entrante, creado: Date.now() + offset };
    animar.current.add(-1);
    setPendiente(temporal);
    setEscribiendo(true);
    try {
      const cuerpo = esDueno ? { rol: "dueno", entrante } : { tel: telefono, nombre: cliente.nombre, entrante };
      const r = await fetch(`/api/sim/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      });
      if (!r.ok) throw new Error(String(r.status));
      const datos = (await r.json()) as EstadoChat;
      setOffset(desfase(datos.ahora));
      const propios = datos.mensajes.filter((m) => m.direccion === "in");
      const delBot = datos.mensajes.filter((m) => m.direccion === "out");
      for (const m of propios) animar.current.delete(m.id);
      setMensajes((a) => unir(a, propios));
      setPendiente(null);
      const falta = ESCRIBIENDO_MS - (performance.now() - t0);
      if (falta > 0) await new Promise((ok) => setTimeout(ok, falta));
      for (const m of delBot) animar.current.add(m.id);
      setEscribiendo(false);
      setMensajes((a) => unir(a, delBot));
    } catch {
      setPendiente(null);
      setEscribiendo(false);
      if (entrante.tipo === "texto") setTexto(entrante.texto);
      setAviso("No se pudo enviar. Revisa la conexión e intenta de nuevo.");
      setTimeout(() => setAviso(null), 3500);
    } finally {
      setOcupado(false);
      if (refrescoPendiente.current) {
        refrescoPendiente.current = false;
        setTimeout(() => void ponerseAlDiaRef.current(), 0);
      }
    }
  }

  function enviarTexto() {
    const t = texto.trim();
    if (!t) return;
    setTexto("");
    void mandar({ tipo: "texto", texto: t });
  }

  async function cambiarCliente(tel: string) {
    setTelefono(tel);
    setPendiente(null);
    setEscribiendo(false);
    setLista(null);
    primeraVez.current = true;
    const url = new URL(window.location.href);
    url.searchParams.set("c", tel.replace(/\D/g, "").slice(-3));
    window.history.replaceState(null, "", url);
    const datos = await cargar(tel, 0);
    if (datos) {
      setOffset(desfase(datos.ahora));
      setMensajes(ordenar(datos.mensajes));
    } else setMensajes([]);
  }

  async function reiniciar() {
    const q = esDueno ? "rol=dueno" : `tel=${encodeURIComponent(telefono)}`;
    await fetch(`/api/sim/${slug}?${q}`, { method: "DELETE" }).catch(() => null);
    setMensajes([]);
    setPendiente(null);
    setEscribiendo(false);
    setLista(null);
  }

  // ---- Desplazamiento al último mensaje

  const visibles = pendiente ? [...mensajes, pendiente] : mensajes;
  useLayoutEffect(() => {
    const el = scroll.current;
    if (!el) return;
    if (primeraVez.current) {
      el.scrollTop = el.scrollHeight;
      primeraVez.current = false;
    } else {
      el.scrollTo({ top: el.scrollHeight, behavior: reducido ? "auto" : "smooth" });
    }
  }, [visibles.length, escribiendo, reducido]);

  // ---- Qué botones siguen vivos

  const respuestas = new Map<number, { respondido: boolean; elegido: string | null }>();
  visibles.forEach((m, i) => {
    if (m.direccion !== "out") return;
    const siguienteIn = visibles.slice(i + 1).find((x) => x.direccion === "in");
    let elegido: string | null = null;
    if (siguienteIn && siguienteIn.cuerpo.tipo !== "texto") {
      const id = (siguienteIn.cuerpo as { id: string }).id;
      if (idsDe(m.cuerpo as Saliente).includes(id)) elegido = id;
    }
    respuestas.set(m.id, { respondido: !!siguienteIn, elegido });
  });

  const entrada = (id: number) =>
    animar.current.has(id)
      ? {
          initial: reducido ? { opacity: 0 } : { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: reducido ? 0.12 : 0.18, ease: CURVA },
        }
      : { initial: false as const };

  const sugerencias = esDueno
    ? ["hoy", "plata", "ocupado 1 hora", "Ana 18:00", "cerrado hoy"]
    : visibles.length === 0
      ? ['Escribir "hola"']
      : [];

  return (
    <div className="flex h-[100dvh] flex-col bg-wa-fondo" style={{ "--acento": local.color } as React.CSSProperties}>
      {/* Tira de simulación, fuera del chat */}
      <div className="flex h-9 shrink-0 items-center gap-2 bg-[#DADDE0] px-3 text-[13px] leading-4 text-[#2B3A42]">
        <span className="font-semibold">Simulación</span>
        <span aria-hidden>·</span>
        {esDueno ? (
          <span className="min-w-0 truncate">Chat de {local.nombreDueno || "el dueño"} (peluquero)</span>
        ) : (
          <label className="flex min-w-0 items-center gap-1">
            <span className="shrink-0">Cliente:</span>
            <span className="relative flex min-w-0 items-center">
              <select
                value={telefono}
                onChange={(e) => void cambiarCliente(e.target.value)}
                className="h-9 min-w-0 appearance-none truncate bg-transparent pr-5 font-semibold text-[#0B141A] underline decoration-1 underline-offset-2 outline-none"
                aria-label="Elegir cliente de ejemplo"
              >
                {clientes.map((c) => (
                  <option key={c.telefono} value={c.telefono}>
                    {c.etiqueta}
                  </option>
                ))}
              </select>
              <svg className="pointer-events-none absolute right-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </label>
        )}
        <button type="button" onClick={() => void reiniciar()} className="ml-auto h-9 shrink-0 px-1 font-semibold text-[#0B141A] underline underline-offset-2">
          Reiniciar
        </button>
      </div>

      <ChatEncabezado emoji={local.emoji} nombre={esDueno ? "Capitán Turnos" : local.nombre} subtitulo="Simulación" />

      <div ref={scroll} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3">
        <div className="pt-3">
          <ChipChat aviso>{esDueno ? "Lo que le llega al peluquero · Datos de ejemplo" : "Chat simulado · Datos de ejemplo"}</ChipChat>
          {visibles.length > 0 && <ChipChat>Hoy</ChipChat>}
        </div>
        {visibles.map((m, i) => {
          const anterior = visibles[i - 1];
          const primera = !anterior || anterior.direccion !== m.direccion;
          const h = hora(m.creado, zona);
          if (m.direccion === "in") {
            const respondido = visibles.slice(i + 1).some((x) => x.direccion === "out");
            return (
              <motion.div key={m.id} {...entrada(m.id)}>
                <Burbuja direccion="out" hora={h} primera={primera} visto={respondido}>
                  {textoDeEntrante(m.cuerpo as Entrante)}
                </Burbuja>
              </motion.div>
            );
          }
          const s = m.cuerpo as Saliente;
          const r = respuestas.get(m.id);
          const vivo = !r?.respondido && !ocupado;
          return (
            <motion.div key={m.id} {...entrada(m.id)}>
              <MensajeBot
                saliente={s}
                hora={h}
                primera={primera}
                deshabilitado={!vivo && (s.tipo === "botones" || s.tipo === "lista")}
                elegido={r?.elegido ?? null}
                onBoton={(b) => void mandar({ tipo: "boton", id: b.id, titulo: b.titulo })}
                onAbrirLista={() => s.tipo === "lista" && setLista(s)}
              />
            </motion.div>
          );
        })}
        <AnimatePresence>
          {escribiendo && (
            <motion.div key="escribiendo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: 0.12 }}>
              <EscribiendoVivo />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {aviso && (
          <motion.div key="aviso" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 bottom-24 z-10">
            <ChipChat aviso>{aviso}</ChipChat>
          </motion.div>
        )}
      </AnimatePresence>

      {sugerencias.length > 1 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto bg-wa-barra px-2 pt-2" style={{ scrollbarWidth: "none" }}>
          {sugerencias.map((t) => (
            <button
              key={t}
              type="button"
              disabled={ocupado}
              onClick={() => void mandar({ tipo: "texto", texto: t })}
              className="h-9 shrink-0 rounded-full border border-wa-verde bg-white px-3 text-[14px] font-semibold whitespace-nowrap text-wa-verde disabled:opacity-50"
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <BarraEscritura
        valor={texto}
        onCambio={setTexto}
        onEnviar={enviarTexto}
        sugerencia={sugerencias.length === 1 ? sugerencias[0] : null}
        onSugerencia={() => void mandar({ tipo: "texto", texto: "hola" })}
        placeholder={esDueno ? "Escribe un comando" : "Mensaje"}
      />

      <AnimatePresence>
        {lista && (
          <motion.div key="lista" className="fixed inset-0 z-20 flex flex-col justify-end">
            <motion.div
              key="velo"
              className="absolute inset-0"
              style={{ background: "rgba(14,14,16,0.4)" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              onClick={() => setLista(null)}
            />
            <motion.div
              key="hoja"
              className="relative"
              initial={reducido ? { opacity: 0 } : { y: "100%" }}
              animate={reducido ? { opacity: 1 } : { y: 0 }}
              exit={reducido ? { opacity: 0 } : { y: "100%" }}
              transition={{ duration: reducido ? 0.12 : 0.24, ease: CURVA }}
            >
              <HojaListaWA
                titulo={lista.boton}
                secciones={lista.secciones}
                onCerrar={() => setLista(null)}
                onElegir={(f) => void mandar({ tipo: "lista", id: f.id, titulo: f.titulo })}
                style={{ maxHeight: "80dvh" }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
