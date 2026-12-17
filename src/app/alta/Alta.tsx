"use client";

// /alta — crear un local con 5 datos (9.5). Una sola pantalla, estilo papel,
// para llenarla de pie en el local. La vista previa usa el motor de verdad:
// lo que se ve es exactamente lo que va a contestar el bot.

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  botonAcortado,
  COLORES,
  colorDeRubro,
  DIAS_SEMANA,
  DURACIONES,
  EJEMPLOS,
  formInicial,
  HORAS,
  localDeForm,
  MAX_SERVICIOS,
  serviciosDeRubro,
  serviciosSinTocar,
  soloDigitos,
  validarAlta,
  type Campo,
  type ErroresAlta,
  type FormAlta,
  type RespuestaAlta,
} from "@/compartido/alta";
import { responder } from "@/engine/motor";
import { hora } from "@/engine/tiempo";
import type { Boton, Rubro, Saliente } from "@/engine/tipos";
import { RUBROS, VERTICALES } from "@/engine/verticales";
import { BotonGrande, Etiqueta, INTERACTIVO, Pie } from "@/ui/basicos";
import { Burbuja, ChatEncabezado, MensajeBot } from "@/ui/chat";
import { MarcoCelular } from "@/ui/marco";

const ORDEN_CAMPOS: Campo[] = ["nombre", "telefono", "nombreDueno", "horario", "servicios"];

export function Alta({ ahoraInicial }: { ahoraInicial: number }) {
  const router = useRouter();
  const [form, setForm] = useState<FormAlta>(() => formInicial("peluqueria"));
  const [colorElegido, setColorElegido] = useState(false);
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorRed, setErrorRed] = useState<string | null>(null);
  const [erroresServidor, setErroresServidor] = useState<ErroresAlta | null>(null);
  const [ahora, setAhora] = useState(ahoraInicial);

  useEffect(() => {
    const t = window.setInterval(() => setAhora(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const errores = useMemo(() => (intento ? validarAlta(form) : null) ?? erroresServidor, [intento, form, erroresServidor]);
  const cambiar = (parcial: Partial<FormAlta>) => {
    setErroresServidor(null);
    setErrorRed(null);
    setForm((f) => ({ ...f, ...parcial }));
  };

  const elegirRubro = (rubro: Rubro) => {
    setErroresServidor(null);
    setForm((f) => ({
      ...f,
      rubro,
      duracionMin: VERTICALES[rubro].duracionMin,
      servicios: serviciosSinTocar(f.servicios) ? serviciosDeRubro(rubro) : f.servicios,
      color: colorElegido ? f.color : colorDeRubro(rubro),
    }));
  };

  const crear = async () => {
    if (enviando) return;
    setIntento(true);
    const problemas = validarAlta(form);
    if (problemas) {
      enfocarPrimerError(problemas);
      return;
    }
    setEnviando(true);
    setErrorRed(null);
    try {
      const r = await fetch("/api/alta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form }),
      });
      const datos = (await r.json()) as RespuestaAlta;
      if (datos.ok && datos.slug && datos.token) {
        router.push(`/alta/listo/${datos.slug}?k=${datos.token}`);
        return;
      }
      if (datos.errores) {
        setErroresServidor(datos.errores);
        enfocarPrimerError(datos.errores);
      } else setErrorRed(datos.error ?? "No se pudo crear. Prueba de nuevo.");
      setEnviando(false);
    } catch {
      setErrorRed("No se pudo crear: revisa la conexión y prueba de nuevo.");
      setEnviando(false);
    }
  };

  const ej = EJEMPLOS[form.rubro];
  const acento = form.color;

  return (
    <main className="min-h-dvh bg-papel" style={{ "--acento": acento } as CSSProperties}>
      <div className="mx-auto flex w-full max-w-[1040px] gap-12 px-4 pt-6 pb-16 sm:px-6 lg:pt-10">
        <div className="min-w-0 flex-1 lg:max-w-[560px]">
          <Etiqueta className="text-tinta-2">Capitán Turnos</Etiqueta>
          <h1 className="text-titulo mt-1 text-tinta">Nuevo local</h1>
          <p className="text-cuerpo mt-1 text-tinta-2">Cinco datos y queda recibiendo reservas.</p>

          <Seccion numero={1} titulo="¿Qué negocio es?">
            <div className="grid grid-cols-3 gap-2">
              {RUBROS.map((r) => (
                <TarjetaRubro key={r} rubro={r} activo={form.rubro === r} onElegir={() => elegirRubro(r)} />
              ))}
            </div>
          </Seccion>

          <Seccion numero={2} titulo="Nombre del local" error={errores?.campos.nombre} id="campo-nombre">
            <Entrada
              valor={form.nombre}
              onCambio={(v) => cambiar({ nombre: v })}
              placeholder={`Ej.: ${ej.local}`}
              etiqueta="Nombre del local"
              invalido={!!errores?.campos.nombre}
              autoCapitalize="words"
              maxLength={60}
            />
          </Seccion>

          <Seccion numero={3} titulo="WhatsApp del dueño" error={errores?.campos.telefono ?? errores?.campos.nombreDueno} id="campo-telefono">
            <div
              className={`flex h-14 overflow-hidden rounded-boton border bg-superficie focus-within:border-acento focus-within:ring-2 focus-within:ring-acento/25 ${
                errores?.campos.telefono ? "border-peligro" : "border-linea"
              }`}
            >
              <span className="numeros flex shrink-0 items-center border-r border-linea bg-papel px-4 text-[17px] font-semibold text-tinta-2" aria-hidden>
                +591
              </span>
              <input
                id="input-telefono"
                className="numeros min-w-0 flex-1 bg-transparent px-4 text-[18px] font-medium text-tinta outline-none placeholder:text-tinta-3"
                inputMode="numeric"
                autoComplete="off"
                aria-label="WhatsApp del dueño, 8 dígitos"
                aria-invalid={!!errores?.campos.telefono}
                placeholder="8 dígitos"
                value={formatoTelefono(form.telefono)}
                onChange={(e) => cambiar({ telefono: soloDigitos(e.target.value).slice(0, 8) })}
              />
            </div>
            <div className="mt-2" id="campo-nombreDueno">
              <Entrada
                valor={form.nombreDueno}
                onCambio={(v) => cambiar({ nombreDueno: v })}
                placeholder={`Su nombre. Ej.: ${ej.dueno}`}
                etiqueta="Nombre del dueño"
                invalido={!!errores?.campos.nombreDueno}
                autoCapitalize="words"
                maxLength={40}
              />
            </div>
            <p className="text-pie mt-2 text-tinta-2">A este número le llegan los avisos de reservas y el resumen de cada noche.</p>
          </Seccion>

          <Seccion numero={4} titulo="Horario" error={errores?.campos.horario} id="campo-horario">
            <div className="flex h-14 items-center gap-2 rounded-boton border border-linea bg-superficie px-2 focus-within:border-acento">
              <span className="pl-2 text-[16px] font-medium text-tinta-2">De</span>
              <SelectorHora etiqueta="Abre" valor={form.desde} onCambio={(v) => cambiar({ desde: v })} />
              <span className="text-[16px] font-medium text-tinta-2">a</span>
              <SelectorHora etiqueta="Cierra" valor={form.hasta} onCambio={(v) => cambiar({ hasta: v })} />
            </div>
            <div className="mt-3 flex justify-between gap-1" role="group" aria-label="Días que atiende">
              {DIAS_SEMANA.map((d) => {
                const activo = form.dias.includes(d.clave);
                return (
                  <button
                    key={d.clave}
                    type="button"
                    aria-pressed={activo}
                    aria-label={d.nombre}
                    onClick={() => cambiar({ dias: activo ? form.dias.filter((x) => x !== d.clave) : [...form.dias, d.clave] })}
                    className={`flex aspect-square max-h-11 max-w-11 min-w-0 flex-1 items-center justify-center rounded-full text-[16px] font-bold ${INTERACTIVO} ${
                      activo ? "bg-tinta text-sobre-tinta" : "border border-linea bg-superficie text-tinta-2"
                    }`}
                  >
                    {d.inicial}
                  </button>
                );
              })}
            </div>
            <label className="mt-3 flex h-14 items-center justify-between gap-3 rounded-boton border border-linea bg-superficie pl-4 pr-2 focus-within:border-acento">
              <span className="text-[16px] font-medium text-tinta-2">Cada turno dura</span>
              <select
                className="numeros h-12 rounded-[12px] bg-papel px-3 text-[17px] font-semibold text-tinta outline-none"
                value={form.duracionMin}
                onChange={(e) => cambiar({ duracionMin: Number(e.target.value) })}
              >
                {DURACIONES.map((m) => (
                  <option key={m} value={m}>
                    {m < 60 ? `${m} min` : m === 60 ? "1 hora" : m === 90 ? "1 hora y media" : `${m / 60} horas`}
                  </option>
                ))}
              </select>
            </label>
          </Seccion>

          <Seccion numero={5} titulo="Servicios y precios" error={errores?.campos.servicios} id="campo-servicios">
            <div className="flex flex-col gap-2">
              {form.servicios.map((s, i) => (
                <FilaServicio
                  key={i}
                  indice={i}
                  nombre={s.nombre}
                  precio={s.precio}
                  error={errores?.filas[i] ?? null}
                  acortado={botonAcortado(s)}
                  puedeQuitar={form.servicios.length > 1}
                  onCambio={(parcial) => cambiar({ servicios: form.servicios.map((x, j) => (j === i ? { ...x, ...parcial } : x)) })}
                  onQuitar={() => cambiar({ servicios: form.servicios.filter((_, j) => j !== i) })}
                />
              ))}
            </div>
            {form.servicios.length < MAX_SERVICIOS && (
              <button
                type="button"
                onClick={() => {
                  cambiar({ servicios: [...form.servicios, { nombre: "", precio: "" }] });
                  requestAnimationFrame(() => document.getElementById(`servicio-${form.servicios.length}`)?.focus());
                }}
                className={`mt-2 flex h-12 w-full items-center justify-center rounded-boton border border-dashed border-tinta-3 text-[16px] font-semibold text-tinta ${INTERACTIVO}`}
              >
                + Agregar servicio
              </button>
            )}
          </Seccion>

          <Seccion titulo="Color">
            <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Color del local">
              {COLORES.map((c) => {
                const activo = form.color === c.valor;
                return (
                  <button
                    key={c.valor}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    aria-label={c.nombre}
                    onClick={() => {
                      setColorElegido(true);
                      cambiar({ color: c.valor });
                    }}
                    className={`flex h-11 w-11 items-center justify-center rounded-full ${INTERACTIVO}`}
                    style={{ background: c.valor, boxShadow: activo ? `0 0 0 3px var(--color-papel), 0 0 0 5px ${c.valor}` : undefined }}
                  >
                    {activo && <Visto />}
                  </button>
                );
              })}
            </div>
          </Seccion>

          <div className="mt-8 lg:hidden">
            <Etiqueta className="mb-2 text-tinta-2">Así le contesta a un cliente nuevo</Etiqueta>
            <div className="overflow-hidden rounded-tarjeta border border-linea">
              <VistaPrevia form={form} ahora={ahora} />
            </div>
          </div>

          <div className="mt-8">
            <BotonGrande className="w-full" onClick={crear} disabled={enviando} interactivo>
              {enviando ? "Creando…" : "Crear local"}
            </BotonGrande>
            {errorRed && (
              <p className="text-cuerpo mt-3 text-center text-peligro" role="alert">
                {errorRed}
              </p>
            )}
            {intento && errores && !errorRed && (
              <p className="mt-3 text-center text-[15px] font-medium text-peligro" role="alert">
                Revisa lo marcado en rojo.
              </p>
            )}
          </div>
          <Pie className="mt-10">Capitán Turnos · Reservas por WhatsApp</Pie>
        </div>

        <aside className="hidden shrink-0 lg:block">
          <div className="sticky top-8">
            <Etiqueta className="mb-3 text-center text-tinta-2">Así le contesta a un cliente nuevo</Etiqueta>
            <MarcoCelular ancho={360} alto={640} hora={hora(ahora)} fondoBarra="#008069" barraOscura>
              <VistaPrevia form={form} ahora={ahora} alto="100%" />
            </MarcoCelular>
          </div>
        </aside>
      </div>
    </main>
  );
}

function enfocarPrimerError(e: ErroresAlta) {
  const campo = ORDEN_CAMPOS.find((c) => e.campos[c]);
  const fila = e.filas.findIndex(Boolean);
  const destino = campo
    ? campo === "telefono"
      ? document.getElementById("input-telefono")
      : document.getElementById(`campo-${campo}`)
    : fila >= 0
      ? document.getElementById(`servicio-${fila}`)
      : null;
  if (!destino) return;
  destino.scrollIntoView({ behavior: "smooth", block: "center" });
  const input = destino instanceof HTMLInputElement ? destino : destino.querySelector("input");
  input?.focus({ preventScroll: true });
}

function formatoTelefono(digitos: string): string {
  return digitos.length > 4 ? `${digitos.slice(0, 4)} ${digitos.slice(4)}` : digitos;
}

// ---------------------------------------------------------------------------
// Piezas del formulario
// ---------------------------------------------------------------------------

function Seccion({
  numero,
  titulo,
  error,
  id,
  children,
}: {
  numero?: number;
  titulo: string;
  error?: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-7" id={id} aria-label={titulo}>
      <h2 className="mb-3 flex items-center gap-2 text-[19px] leading-6 font-bold text-tinta">
        {numero != null && (
          <span className="numeros flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-acento text-[14px] font-bold text-white" aria-hidden>
            {numero}
          </span>
        )}
        {titulo}
      </h2>
      {children}
      {error && (
        <p className="mt-2 text-[15px] leading-5 font-medium text-peligro" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function TarjetaRubro({ rubro, activo, onElegir }: { rubro: Rubro; activo: boolean; onElegir: () => void }) {
  const v = VERTICALES[rubro];
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onElegir}
      className={`relative flex h-[104px] flex-col items-center justify-center gap-2 rounded-tarjeta bg-superficie ${INTERACTIVO} ${
        activo ? "border-2 border-acento" : "border border-linea"
      }`}
      style={activo ? { background: "color-mix(in srgb, var(--acento) 6%, white)" } : undefined}
    >
      <span className="text-[34px] leading-none" aria-hidden>
        {v.emoji}
      </span>
      <span className="text-[16px] leading-5 font-semibold text-tinta">{v.nombre}</span>
      {activo && (
        <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-acento" aria-hidden>
          <Visto tamano={12} />
        </span>
      )}
    </button>
  );
}

function Visto({ tamano = 18 }: { tamano?: number }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12.5 10 17.5 19 7" />
    </svg>
  );
}

function Entrada({
  valor,
  onCambio,
  placeholder,
  etiqueta,
  invalido,
  autoCapitalize,
  maxLength,
  id,
}: {
  valor: string;
  onCambio: (v: string) => void;
  placeholder: string;
  etiqueta: string;
  invalido?: boolean;
  autoCapitalize?: string;
  maxLength?: number;
  id?: string;
}) {
  return (
    <input
      id={id}
      className={`h-14 w-full rounded-boton border bg-superficie px-4 text-[18px] font-medium text-tinta outline-none placeholder:font-normal placeholder:text-tinta-3 focus:border-acento focus:ring-2 focus:ring-acento/25 ${
        invalido ? "border-peligro" : "border-linea"
      }`}
      value={valor}
      onChange={(e) => onCambio(e.target.value)}
      placeholder={placeholder}
      aria-label={etiqueta}
      aria-invalid={invalido}
      autoCapitalize={autoCapitalize}
      autoComplete="off"
      maxLength={maxLength}
    />
  );
}

function SelectorHora({ etiqueta, valor, onCambio }: { etiqueta: string; valor: string; onCambio: (v: string) => void }) {
  return (
    <select
      className="numeros h-11 min-w-0 flex-1 rounded-[12px] bg-papel px-3 text-[18px] font-bold text-tinta outline-none"
      value={valor}
      onChange={(e) => onCambio(e.target.value)}
      aria-label={`${etiqueta} a las`}
    >
      {HORAS.map((h) => (
        <option key={h} value={h}>
          {h}
        </option>
      ))}
    </select>
  );
}

function FilaServicio({
  indice,
  nombre,
  precio,
  error,
  acortado,
  puedeQuitar,
  onCambio,
  onQuitar,
}: {
  indice: number;
  nombre: string;
  precio: string;
  error: string | null;
  acortado: string | null;
  puedeQuitar: boolean;
  onCambio: (p: { nombre?: string; precio?: string }) => void;
  onQuitar: () => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <input
          id={`servicio-${indice}`}
          className={`h-14 min-w-0 flex-1 rounded-boton border bg-superficie px-4 text-[17px] font-medium text-tinta outline-none placeholder:font-normal placeholder:text-tinta-3 focus:border-acento focus:ring-2 focus:ring-acento/25 ${
            error && !nombre.trim() ? "border-peligro" : "border-linea"
          }`}
          value={nombre}
          placeholder="Servicio"
          aria-label={`Servicio ${indice + 1}`}
          autoCapitalize="sentences"
          autoComplete="off"
          maxLength={60}
          onChange={(e) => onCambio({ nombre: e.target.value })}
        />
        <label
          className={`flex h-14 w-[104px] shrink-0 items-center rounded-boton border bg-superficie pl-3 focus-within:border-acento focus-within:ring-2 focus-within:ring-acento/25 ${
            error && nombre.trim() ? "border-peligro" : "border-linea"
          }`}
        >
          <span className="text-[16px] font-semibold text-tinta-2">Bs</span>
          <input
            className="numeros h-full w-full min-w-0 bg-transparent pr-3 pl-2 text-[18px] font-bold text-tinta outline-none placeholder:font-normal placeholder:text-tinta-3"
            inputMode="numeric"
            value={precio}
            placeholder="0"
            aria-label={`Precio del servicio ${indice + 1}, en bolivianos`}
            autoComplete="off"
            onChange={(e) => onCambio({ precio: soloDigitos(e.target.value).slice(0, 5) })}
          />
        </label>
        <button
          type="button"
          onClick={onQuitar}
          disabled={!puedeQuitar}
          aria-label={`Quitar ${nombre.trim() || "este servicio"}`}
          className={`flex h-14 w-11 shrink-0 items-center justify-center rounded-boton text-tinta-2 disabled:opacity-30 ${INTERACTIVO}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      {error ? (
        <p className="mt-1 pl-1 text-[14px] leading-5 font-medium text-peligro">{error}</p>
      ) : acortado ? (
        <p className="mt-1 pl-1 text-[14px] leading-5 text-tinta-2">
          En el botón se verá: <span className="font-semibold text-tinta">{acortado}</span>
        </p>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Vista previa: el motor de verdad con los datos escritos
// ---------------------------------------------------------------------------

interface Conversacion {
  primero: Saliente;
  elegido: Boton | null;
  segundo: Saliente | null;
}

function conversacionDe(form: FormAlta, ahora: number): Conversacion | null {
  try {
    const local = localDeForm(form);
    const ctx = {
      ahora,
      local,
      cliente: { telefono: "+591 70000000", nombre: "Ana", servicioHabitualId: null, reserva: null },
      ocupados: [],
    };
    const r1 = responder(null, { tipo: "texto", texto: "hola" }, ctx);
    const primero = r1.salientes[0];
    if (!primero) return null;
    const boton = primero.tipo === "botones" ? (primero.botones.find((b) => b.id.startsWith("h:")) ?? null) : null;
    if (!boton) return { primero, elegido: null, segundo: null };
    const r2 = responder(r1.estado, { tipo: "boton", id: boton.id, titulo: boton.titulo }, ctx);
    return { primero, elegido: boton, segundo: r2.salientes[0] ?? null };
  } catch {
    return null;
  }
}

function VistaPrevia({ form, ahora, alto }: { form: FormAlta; ahora: number; alto?: string }) {
  const conv = useMemo(() => conversacionDe(form, ahora), [form, ahora]);
  const local = useMemo(() => localDeForm(form), [form]);
  const h = hora(ahora);
  return (
    <div className="flex flex-col bg-wa-fondo" style={{ height: alto }}>
      <ChatEncabezado emoji={local.emoji} nombre={local.nombre} subtitulo="Vista previa" />
      <div className="min-h-0 flex-1 overflow-y-auto pt-2 pb-4">
        <Burbuja direccion="out" hora={h}>
          hola
        </Burbuja>
        {conv ? (
          <>
            <MensajeBot saliente={conv.primero} hora={h} deshabilitado={!!conv.elegido} elegido={conv.elegido?.id ?? null} />
            {conv.elegido && (
              <Burbuja direccion="out" hora={h}>
                {conv.elegido.titulo}
              </Burbuja>
            )}
            {conv.segundo && <MensajeBot saliente={conv.segundo} hora={h} />}
          </>
        ) : (
          <Burbuja direccion="in" hora={h}>
            Completa el horario para ver la respuesta.
          </Burbuja>
        )}
      </div>
    </div>
  );
}
