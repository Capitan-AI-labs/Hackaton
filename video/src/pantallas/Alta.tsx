// El formulario de alta (9.5) tal como lo llena quien vende: rubro, nombre,
// WhatsApp del dueño, horario y servicios. Puro: el progreso entra por props.
import type { ReactNode } from "react";
import { BotonGrande, Etiqueta } from "../../../src/ui/basicos";
import { VERTICALES, RUBROS } from "../../../src/engine/verticales";
import type { Rubro } from "../../../src/engine/tipos";

export interface EstadoAlta {
  /** Rubro elegido y cuánto se ve la selección (0..1). */
  rubro: Rubro;
  eleccion: number;
  nombre: string;
  telefono: string;
  /** 0..1: aparecen los selectores de horario. */
  horario: number;
  /** L..D: 0 apagado, 1 encendido. */
  dias: number[];
  servicios: { nombre: string; precio: number; p: number }[];
  /** Campo que se está llenando (para marcar el borde). */
  activo: number;
  presionado: boolean;
  color: string;
}

function Campo({ etiqueta, activo, children }: { etiqueta: string; activo: boolean; children: ReactNode }) {
  return (
    <div className="mt-5 first:mt-0">
      <Etiqueta className={activo ? "text-tinta" : "text-tinta-2"}>{etiqueta}</Etiqueta>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Caja({ children, activa, ancho, color }: { children: ReactNode; activa: boolean; ancho?: number; color: string }) {
  return (
    <div
      className="flex h-14 items-center whitespace-nowrap rounded-boton bg-superficie px-4 text-[17px] leading-6 font-medium text-tinta"
      style={{ width: ancho, border: `${activa ? 2 : 1}px solid ${activa ? color : "var(--color-linea)"}`, paddingInline: activa ? 15 : 16 }}
    >
      {children}
    </div>
  );
}

const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

export function FormularioAlta({ e }: { e: EstadoAlta }) {
  return (
    <div className="relative w-[560px] rounded-tarjeta border border-linea bg-superficie p-6">
      <Campo etiqueta="Rubro" activo={e.activo === 1}>
        <div className="grid grid-cols-3 gap-2">
          {RUBROS.map((r) => {
            const v = VERTICALES[r];
            const on = r === e.rubro ? e.eleccion : 0;
            return (
              <div
                key={r}
                className="flex h-16 items-center justify-center gap-2 rounded-boton text-[17px] leading-6 font-semibold text-tinta"
                style={{
                  border: `${on > 0.5 ? 2 : 1}px solid ${on > 0.5 ? e.color : "var(--color-linea)"}`,
                  background: on > 0 ? `color-mix(in srgb, ${e.color} ${Math.round(on * 10)}%, white)` : "var(--color-superficie)",
                  transform: `scale(${1 + 0.03 * Math.sin(Math.PI * on)})`,
                }}
              >
                <span className="text-[22px]">{v.emoji}</span>
                {v.nombre}
              </div>
            );
          })}
        </div>
      </Campo>

      <Campo etiqueta="Nombre del local" activo={e.activo === 2}>
        <Caja activa={e.activo === 2} color={e.color}>
          {e.nombre ? e.nombre : <span className="text-tinta-3">Ej.: Barbería Juan</span>}
          {e.activo === 2 && <span className="ml-[2px] inline-block h-6 w-[2px] bg-tinta" />}
        </Caja>
      </Campo>

      <Campo etiqueta="WhatsApp del dueño" activo={e.activo === 3}>
        <Caja activa={e.activo === 3} color={e.color}>
          <span className="numeros mr-3 border-r border-linea pr-3 text-tinta-2">+591</span>
          <span className="numeros">{e.telefono}</span>
          {e.activo === 3 && <span className="ml-[2px] inline-block h-6 w-[2px] bg-tinta" />}
        </Caja>
      </Campo>

      <Campo etiqueta="Horario" activo={e.activo === 4}>
        <div className="flex items-center gap-2">
          {["De 09:00", "a 19:00"].map((t) => (
            <div key={t} style={{ opacity: 0.35 + 0.65 * e.horario }}>
              <Caja activa={e.activo === 4 && e.horario > 0.5} color={e.color} ancho={108}>
                <span className="numeros">{t}</span>
              </Caja>
            </div>
          ))}
          <div className="ml-2 flex gap-1">
            {DIAS.map((d, i) => {
              const on = e.dias[i] ?? 0;
              return (
                <span
                  key={d}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[14px] font-bold"
                  style={{
                    background: on > 0.5 ? "var(--color-tinta)" : "var(--color-superficie)",
                    color: on > 0.5 ? "#FFFFFF" : "var(--color-tinta-3)",
                    border: "1px solid var(--color-linea)",
                    transform: `scale(${1 + 0.12 * Math.sin(Math.PI * on)})`,
                  }}
                >
                  {d}
                </span>
              );
            })}
          </div>
        </div>
      </Campo>

      <Campo etiqueta="Servicios y precios" activo={e.activo === 5}>
        <div className="flex flex-col gap-2" style={{ minHeight: 3 * 48 + 2 * 8 }}>
          {e.servicios
            .filter((s) => s.p > 0)
            .map((s) => (
              <div key={s.nombre} className="flex h-12 items-center gap-3" style={{ opacity: s.p, transform: `translateY(${(1 - s.p) * 8}px)` }}>
                <span className="flex-1 text-[17px] leading-6 font-semibold text-tinta">{s.nombre}</span>
                <span className="text-[17px] font-semibold text-tinta-2">Bs</span>
                <span className="numeros flex h-11 w-20 items-center justify-end rounded-[12px] border border-linea px-3 text-[17px] font-semibold text-tinta">
                  {s.precio}
                </span>
              </div>
            ))}
        </div>
      </Campo>

      <div className="mt-6" style={{ "--acento": e.color } as React.CSSProperties}>
        <BotonGrande variante="acento" className="w-full" presionado={e.presionado}>
          Crear local
        </BotonGrande>
      </div>
    </div>
  );
}
