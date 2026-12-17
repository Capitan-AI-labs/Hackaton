// Pestaña "Mi plata": barras de la semana o del mes, comparación y cifras. Puros.

import type { CSSProperties } from "react";

export interface BarraVista {
  etiqueta: string;
  monto: number;
  estado: "pasado" | "actual" | "futuro";
  detalle: string;
}

const ALTO_MAX = 120;
const ESCALON_MS = 40;
const DURACION_MS = 400;

/** Progreso de cada barra (crecen escalonadas 40 ms, 400 ms cada una). */
export function crecimientoBarra(i: number, progresoTotal: number, total: number): number {
  const totalMs = (total - 1) * ESCALON_MS + DURACION_MS;
  const t = progresoTotal * totalMs - i * ESCALON_MS;
  const x = Math.max(0, Math.min(1, t / DURACION_MS));
  return 1 - Math.pow(1 - x, 4);
}

export function Barras({
  barras,
  seleccion = null,
  onSeleccion,
  progreso = 1,
  style,
}: {
  barras: BarraVista[];
  seleccion?: number | null;
  onSeleccion?: (i: number | null) => void;
  /** 0..1, ya sin curva: el escalonado se calcula aquí. */
  progreso?: number;
  style?: CSSProperties;
}) {
  const max = Math.max(1, ...barras.map((b) => b.monto));
  const ancho = barras.length > 5 ? 32 : 40;
  const elegidaBarra = seleccion != null ? barras[seleccion] : null;
  // Posición horizontal del globo: centrado sobre la barra, sin salirse.
  const sel = seleccion ?? 0;
  const centro = ((sel + 0.5) / barras.length) * 100;
  return (
    <div className="relative" style={style}>
      <div className="relative h-10">
        {elegidaBarra && (
          <span
            className="numeros absolute top-0 whitespace-nowrap rounded-[10px] bg-tinta px-3 py-2 text-[15px] leading-5 font-semibold text-sobre-tinta"
            style={
              // Izquierda: el globo arranca en su barra; derecha: termina en su barra; al medio, centrado.
              sel <= (barras.length - 1) / 2 - 1
                ? { left: `${(sel / barras.length) * 100}%` }
                : sel >= (barras.length - 1) / 2 + 1
                  ? { right: `${((barras.length - 1 - sel) / barras.length) * 100}%` }
                  : { left: `${centro}%`, transform: "translateX(-50%)" }
            }
          >
            {elegidaBarra.detalle}
          </span>
        )}
      </div>
      <div className="relative flex items-end justify-between px-1" style={{ height: ALTO_MAX + 28 }}>
        {barras.map((b, i) => {
          const h = b.estado === "futuro" ? 0 : Math.max(b.monto > 0 ? 6 : 2, (b.monto / max) * ALTO_MAX);
          const g = crecimientoBarra(i, progreso, barras.length);
          const elegida = seleccion === i;
          const atenuada = seleccion != null && !elegida;
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSeleccion?.(elegida ? null : i)}
              className="relative flex flex-col items-center justify-end"
              style={{ height: ALTO_MAX + 28, width: ancho + 8 }}
              aria-label={b.detalle}
              aria-pressed={elegida}
            >
              {b.estado === "futuro" ? (
                <span
                  className="block rounded-[8px]"
                  style={{ width: ancho, height: 28, border: "2px dashed #8A8A93", opacity: atenuada ? 0.3 : 0.8 }}
                />
              ) : (
                <span
                  className="block rounded-[8px]"
                  style={{
                    width: ancho,
                    height: Math.max(2, h * g),
                    background: b.estado === "actual" ? "var(--color-acento)" : b.monto > 0 ? "var(--color-tinta)" : "var(--color-linea)",
                    opacity: atenuada ? 0.25 : 1,
                  }}
                />
              )}
              <span
                className={`numeros mt-2 text-[13px] leading-4 ${b.estado === "actual" ? "font-bold text-tinta" : "font-semibold text-tinta-2"}`}
              >
                {b.etiqueta}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Comparacion({ texto, tono }: { texto: string; tono: "sube" | "baja" | "igual" }) {
  const color = tono === "sube" ? "text-sube" : tono === "baja" ? "text-baja" : "text-tinta-2";
  return <div className={`numeros text-[17px] leading-6 font-semibold ${color}`}>{texto}</div>;
}

export function Cifras({ items }: { items: { valor: number; etiqueta: string }[] }) {
  return (
    <div className="grid rounded-tarjeta border border-linea bg-superficie" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((it, i) => (
        <div key={it.etiqueta} className={`px-3 py-4 ${i > 0 ? "border-l border-linea" : ""}`}>
          <div className="text-titulo numeros text-tinta">{it.valor}</div>
          <div className="text-etiqueta mt-1 uppercase text-tinta-2">
            {it.etiqueta}
          </div>
        </div>
      ))}
    </div>
  );
}
