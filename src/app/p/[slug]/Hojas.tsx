"use client";
// Hojas inferiores de la app: "¿Qué le hiciste?", una reserva, un horario
// libre, un horario bloqueado y el precio de un servicio.

import { useRef, useState } from "react";
import { ACTIVAS } from "@/engine/agenda";
import { bs } from "@/engine/formato";
import { hora } from "@/engine/tiempo";
import type { Reserva, Servicio } from "@/engine/tipos";
import type { LocalVista } from "@/compartido/tipos-app";
import type { DatosVista } from "@/cliente/cola";
import { BotonGrande, Pie } from "@/ui/basicos";
import { BotonServicio } from "@/ui/hoy";
import { HojaInferior } from "./vivos";

export type HojaEstado =
  | null
  | { tipo: "cliente" }
  | { tipo: "precio"; servicioId: number }
  | { tipo: "reserva"; id: number }
  | { tipo: "libre"; inicio: number; paso: "menu" | "anotar" }
  | { tipo: "ocupado"; bloqueoId: number; inicio: number; fin: number };

/** Botón de servicio que, mantenido apretado medio segundo, abre el precio. */
function ServicioApretable({ s, onToque, onLargo }: { s: Servicio; onToque: () => void; onLargo: () => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const largo = useRef(false);
  const soltar = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  return (
    <BotonServicio
      nombre={s.nombre}
      precio={s.precioBs}
      interactivo
      onClick={() => {
        if (largo.current) {
          largo.current = false;
          return;
        }
        onToque();
      }}
      eventos={{
        onPointerDown: () => {
          largo.current = false;
          soltar();
          timer.current = setTimeout(() => {
            largo.current = true;
            try {
              navigator.vibrate?.(8);
            } catch {}
            onLargo();
          }, 500);
        },
        onPointerUp: soltar,
        onPointerLeave: soltar,
        onPointerCancel: soltar,
        onContextMenu: (e) => e.preventDefault(),
      }}
    />
  );
}

function EditorPrecio({ s, onGuardar }: { s: Servicio; onGuardar: (precio: number) => void }) {
  const [valor, setValor] = useState(String(s.precioBs));
  const n = Number(valor);
  const valido = /^\d{1,5}$/.test(valor) && n > 0;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valido) onGuardar(n);
      }}
    >
      <label className="flex h-20 items-center gap-3 rounded-boton border border-linea bg-papel px-5">
        <span className="text-[28px] leading-8 font-extrabold text-tinta">Bs</span>
        <input
          autoFocus
          value={valor}
          onChange={(e) => setValor(e.target.value.replace(/\D/g, "").slice(0, 5))}
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={`Precio de ${s.nombre} en bolivianos`}
          className="numeros min-w-0 flex-1 bg-transparent text-[48px] leading-[52px] font-extrabold tracking-[-0.02em] text-tinta outline-none"
        />
      </label>
      <p className="text-cuerpo mt-3 text-tinta-2">Las reservas que ya están anotadas mantienen su precio.</p>
      <BotonGrande tipo="submit" className="mt-5 w-full" interactivo disabled={!valido}>
        Guardar
      </BotonGrande>
    </form>
  );
}

export function Hojas({
  hoja,
  onCerrar,
  onCambiar,
  local,
  vista,
  reducido,
  servicioDe,
  onLlego,
  onNoVino,
  onCancelar,
  onSinReserva,
  onAnotar,
  onBloquear,
  onDesbloquear,
  onPrecio,
}: {
  hoja: HojaEstado;
  onCerrar: () => void;
  onCambiar: (h: HojaEstado) => void;
  local: LocalVista;
  vista: DatosVista;
  ahora: number;
  reducido: boolean;
  servicioDe: (id: number | null) => Servicio | undefined;
  onLlego: (r: Reserva) => void;
  onNoVino: (r: Reserva) => void;
  onCancelar: (r: Reserva) => void;
  onSinReserva: (s: Servicio) => void;
  onAnotar: (inicio: number, s: Servicio, nombre: string) => void;
  onBloquear: (inicio: number) => void;
  onDesbloquear: (id: number, inicio: number, fin: number) => void;
  onPrecio: (s: Servicio, precio: number) => void;
}) {
  const [nombre, setNombre] = useState("");
  const zona = local.zona;

  let titulo: React.ReactNode = null;
  let etiqueta = "Opciones";
  let cuerpo: React.ReactNode = null;

  if (hoja?.tipo === "cliente") {
    titulo = "¿Qué le hiciste?";
    etiqueta = "Cliente sin reserva";
    cuerpo = (
      <>
        <div className="flex flex-col gap-2">
          {vista.servicios.map((s) => (
            <ServicioApretable key={s.id} s={s} onToque={() => onSinReserva(s)} onLargo={() => onCambiar({ tipo: "precio", servicioId: s.id })} />
          ))}
        </div>
        <Pie className="mt-4">Mantén apretado un servicio para cambiar su precio.</Pie>
      </>
    );
  } else if (hoja?.tipo === "precio") {
    const s = servicioDe(hoja.servicioId);
    if (s) {
      titulo = `Precio de ${s.nombre}`;
      etiqueta = `Precio de ${s.nombre}`;
      cuerpo = (
        <EditorPrecio
          key={s.id}
          s={s}
          onGuardar={(precio) => {
            onPrecio(s, precio);
            onCambiar({ tipo: "cliente" });
          }}
        />
      );
    }
  } else if (hoja?.tipo === "reserva") {
    const r = vista.reservas.find((x) => x.id === hoja.id);
    if (r && ACTIVAS.has(r.estado)) {
      const s = servicioDe(r.servicioId);
      titulo = (
        <>
          <span className="numeros">{hora(r.inicio, zona)}</span> · {r.nombre?.trim() || "Cliente"}
        </>
      );
      etiqueta = `Reserva de las ${hora(r.inicio, zona)}`;
      cuerpo = (
        <>
          <p className="text-cuerpo numeros -mt-2 mb-5 text-tinta-2">
            {s?.nombre ?? "Servicio"} · {bs(r.precioBs)}
            {r.origen === "bot" ? " · por WhatsApp" : ""}
          </p>
          <div className="flex flex-col gap-2">
            <BotonGrande variante="acento" className="w-full" interactivo onClick={() => onLlego(r)}>
              Llegó
            </BotonGrande>
            <BotonGrande variante="borde" className="w-full" interactivo onClick={() => onNoVino(r)}>
              No vino
            </BotonGrande>
            <BotonGrande variante="borde" className="w-full" interactivo onClick={() => onCancelar(r)}>
              Cancelar reserva
            </BotonGrande>
          </div>
        </>
      );
    }
  } else if (hoja?.tipo === "libre") {
    const h = hora(hoja.inicio, zona);
    if (hoja.paso === "menu") {
      titulo = (
        <>
          <span className="numeros">{h}</span> · libre
        </>
      );
      etiqueta = `Horario libre de las ${h}`;
      cuerpo = (
        <div className="flex flex-col gap-2">
          <BotonGrande
            variante="tinta"
            className="w-full"
            interactivo
            onClick={() => {
              setNombre("");
              onCambiar({ tipo: "libre", inicio: hoja.inicio, paso: "anotar" });
            }}
          >
            Anotar reserva
          </BotonGrande>
          <BotonGrande variante="borde" className="w-full" interactivo onClick={() => onBloquear(hoja.inicio)}>
            Bloquear este horario
          </BotonGrande>
        </div>
      );
    } else {
      titulo = (
        <>
          Anotar a las <span className="numeros">{h}</span>
        </>
      );
      etiqueta = `Anotar reserva a las ${h}`;
      cuerpo = (
        <>
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value.slice(0, 40))}
            placeholder="Nombre (si quieres)"
            aria-label="Nombre del cliente"
            autoComplete="off"
            className="text-cuerpo h-14 w-full rounded-boton border border-linea bg-papel px-4 text-tinta outline-none placeholder:text-tinta-3 focus:border-tinta"
          />
          <p className="text-etiqueta mt-5 mb-2 uppercase text-tinta-2">¿Qué le vas a hacer?</p>
          <div className="flex flex-col gap-2">
            {vista.servicios.map((s) => (
              <BotonServicio key={s.id} nombre={s.nombre} precio={s.precioBs} interactivo onClick={() => onAnotar(hoja.inicio, s, nombre)} />
            ))}
          </div>
        </>
      );
    }
  } else if (hoja?.tipo === "ocupado") {
    titulo = (
      <>
        Ocupado de <span className="numeros">{hora(hoja.inicio, zona)}</span> a <span className="numeros">{hora(hoja.fin, zona)}</span>
      </>
    );
    etiqueta = "Horario bloqueado";
    cuerpo = (
      <>
        <p className="text-cuerpo -mt-2 mb-5 text-tinta-2">En este rato el bot no ofrece horarios.</p>
        <BotonGrande variante="borde" className="w-full" interactivo onClick={() => onDesbloquear(hoja.bloqueoId, hoja.inicio, hoja.fin)}>
          Desbloquear
        </BotonGrande>
      </>
    );
  }

  return (
    <HojaInferior abierta={!!hoja && !!cuerpo} onCerrar={onCerrar} titulo={titulo} etiqueta={etiqueta} reducido={reducido}>
      {cuerpo}
    </HojaInferior>
  );
}
